-- ============ KNOWLEDGE CENTER ============
CREATE TABLE public.knowledge_articles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  section TEXT NOT NULL DEFAULT 'guides',
  title TEXT NOT NULL,
  meta_title TEXT,
  meta_description TEXT,
  executive_summary TEXT NOT NULL DEFAULT '',
  introduction TEXT NOT NULL DEFAULT '',
  why_it_matters TEXT NOT NULL DEFAULT '',
  body_md TEXT NOT NULL DEFAULT '',
  best_practices TEXT NOT NULL DEFAULT '',
  common_mistakes TEXT NOT NULL DEFAULT '',
  faq JSONB NOT NULL DEFAULT '[]'::jsonb,
  related_metrics TEXT[] NOT NULL DEFAULT '{}',
  keywords TEXT[] NOT NULL DEFAULT '{}',
  is_published BOOLEAN NOT NULL DEFAULT false,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_cornerstone BOOLEAN NOT NULL DEFAULT false,
  view_count INTEGER NOT NULL DEFAULT 0,
  reading_minutes INTEGER NOT NULL DEFAULT 5,
  published_at TIMESTAMP WITH TIME ZONE,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT knowledge_articles_section_check
    CHECK (section IN ('guides','dictionary','academy','comparison','cornerstone'))
);

CREATE INDEX knowledge_articles_section_idx ON public.knowledge_articles (section) WHERE is_published;
CREATE INDEX knowledge_articles_metrics_idx ON public.knowledge_articles USING GIN (related_metrics);

GRANT SELECT ON public.knowledge_articles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.knowledge_articles TO authenticated;
GRANT ALL ON public.knowledge_articles TO service_role;

ALTER TABLE public.knowledge_articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone reads published articles"
  ON public.knowledge_articles FOR SELECT
  TO anon, authenticated
  USING (is_published OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins insert articles"
  ON public.knowledge_articles FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update articles"
  ON public.knowledge_articles FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins delete articles"
  ON public.knowledge_articles FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER knowledge_articles_updated_at
  BEFORE UPDATE ON public.knowledge_articles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.bump_article_views(_slug TEXT)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.knowledge_articles
     SET view_count = view_count + 1
   WHERE slug = _slug AND is_published;
$$;

REVOKE ALL ON FUNCTION public.bump_article_views(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bump_article_views(TEXT) TO anon, authenticated;

-- ============ REFUND MANAGEMENT ============
CREATE TABLE public.refund_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.payment_orders(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  customer_email TEXT,
  credits_consumed INTEGER NOT NULL DEFAULT 0,
  days_since_payment INTEGER,
  meets_standard_policy BOOLEAN NOT NULL DEFAULT false,
  eligibility_notes TEXT,
  ai_summary TEXT,
  ai_recommendation TEXT,
  status TEXT NOT NULL DEFAULT 'submitted',
  admin_note TEXT,
  refund_amount_paise INTEGER,
  decided_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  decided_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT refund_requests_status_check
    CHECK (status IN ('submitted','under_review','info_requested','approved','declined','withdrawn'))
);

CREATE INDEX refund_requests_user_idx ON public.refund_requests (user_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE ON public.refund_requests TO authenticated;
GRANT ALL ON public.refund_requests TO service_role;

ALTER TABLE public.refund_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own refund requests"
  ON public.refund_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users create own refund requests"
  ON public.refund_requests FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins update refund requests"
  ON public.refund_requests FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER refund_requests_updated_at
  BEFORE UPDATE ON public.refund_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.refund_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  request_id UUID NOT NULL REFERENCES public.refund_requests(id) ON DELETE CASCADE,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_role TEXT NOT NULL DEFAULT 'customer',
  body TEXT NOT NULL,
  is_internal BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT refund_messages_role_check CHECK (author_role IN ('customer','admin','system'))
);

CREATE INDEX refund_messages_request_idx ON public.refund_messages (request_id, created_at);

GRANT SELECT, INSERT ON public.refund_messages TO authenticated;
GRANT ALL ON public.refund_messages TO service_role;

ALTER TABLE public.refund_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants read refund messages"
  ON public.refund_messages FOR SELECT
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR (
      is_internal = false
      AND EXISTS (
        SELECT 1 FROM public.refund_requests r
        WHERE r.id = refund_messages.request_id AND r.user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Participants write refund messages"
  ON public.refund_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND (
      public.has_role(auth.uid(), 'admin')
      OR (
        author_role = 'customer'
        AND is_internal = false
        AND EXISTS (
          SELECT 1 FROM public.refund_requests r
          WHERE r.id = refund_messages.request_id AND r.user_id = auth.uid()
        )
      )
    )
  );

-- ============ SECURITY: block self-escalation of credits/status ============
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Trusted paths (service role, security-definer credit logic) have no JWT role
  -- of 'authenticated'; admins are allowed to manage credits and status.
  IF current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'authenticated' THEN
    RETURN NEW;
  END IF;

  IF public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  NEW.credits := OLD.credits;
  NEW.status := OLD.status;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_profile_privileged_columns() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.protect_profile_privileged_columns() FROM anon, authenticated;

CREATE TRIGGER profiles_protect_privileged_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileged_columns();
