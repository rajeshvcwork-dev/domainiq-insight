CREATE TABLE IF NOT EXISTS public.domain_searches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  domain text NOT NULL,
  search_count integer NOT NULL DEFAULT 1,
  first_searched_at timestamptz NOT NULL DEFAULT now(),
  last_searched_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, domain)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.domain_searches TO authenticated;
GRANT ALL ON public.domain_searches TO service_role;

ALTER TABLE public.domain_searches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own domain searches" ON public.domain_searches
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER domain_searches_updated_at
  BEFORE UPDATE ON public.domain_searches
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.payment_orders
  ADD COLUMN IF NOT EXISTS refunded_at timestamptz,
  ADD COLUMN IF NOT EXISTS refund_note text;

CREATE OR REPLACE FUNCTION public.consume_credit(_domain text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid UUID := auth.uid();
  _is_admin BOOLEAN;
  _cost INTEGER;
  _remaining INTEGER;
  _status TEXT;
  _norm TEXT := lower(trim(_domain));
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;

  SELECT public.has_role(_uid, 'admin') INTO _is_admin;

  IF _is_admin THEN
    INSERT INTO public.credit_ledger (user_id, delta, reason, domain)
    VALUES (_uid, 0, 'admin_search', _norm);

    INSERT INTO public.domain_searches (user_id, domain)
    VALUES (_uid, _norm)
    ON CONFLICT (user_id, domain) DO UPDATE
      SET search_count = public.domain_searches.search_count + 1,
          last_searched_at = now();

    RETURN 999999;
  END IF;

  SELECT credits_per_search INTO _cost FROM public.app_settings WHERE id = 1;
  _cost := COALESCE(_cost, 1);

  SELECT credits, status INTO _remaining, _status
  FROM public.profiles WHERE user_id = _uid FOR UPDATE;

  IF _remaining IS NULL THEN RAISE EXCEPTION 'payment_required'; END IF;
  IF _status <> 'active' THEN RAISE EXCEPTION 'payment_required'; END IF;
  IF _remaining < _cost THEN RAISE EXCEPTION 'insufficient_credits'; END IF;

  UPDATE public.profiles SET credits = credits - _cost WHERE user_id = _uid;

  INSERT INTO public.credit_ledger (user_id, delta, reason, domain)
  VALUES (_uid, -_cost, 'domain_search', _norm);

  INSERT INTO public.domain_searches (user_id, domain)
  VALUES (_uid, _norm)
  ON CONFLICT (user_id, domain) DO UPDATE
    SET search_count = public.domain_searches.search_count + 1,
        last_searched_at = now();

  RETURN _remaining - _cost;
END;
$function$;

INSERT INTO public.domain_searches (user_id, domain, search_count, first_searched_at, last_searched_at)
SELECT user_id, lower(trim(domain)), count(*), min(created_at), max(created_at)
FROM public.credit_ledger
WHERE domain IS NOT NULL AND reason IN ('domain_search','admin_search')
GROUP BY user_id, lower(trim(domain))
ON CONFLICT (user_id, domain) DO NOTHING;