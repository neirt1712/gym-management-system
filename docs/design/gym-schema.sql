--
-- PostgreSQL database dump
--




--
-- Name: btree_gist; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public;


--
-- Name: EXTENSION btree_gist; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION btree_gist IS 'support for indexing common datatypes in GiST';


--
-- Name: pg_trgm; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;


--
-- Name: EXTENSION pg_trgm; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pg_trgm IS 'text similarity measurement and index searching based on trigrams';


--
-- Name: unaccent; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA public;


--
-- Name: EXTENSION unaccent; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION unaccent IS 'text search dictionary that removes accents';


--
-- Name: AppointmentStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."AppointmentStatus" AS ENUM (
    'PENDING',
    'CONFIRMED',
    'REJECTED',
    'CANCELLED',
    'COMPLETED',
    'NO_SHOW'
);


--
-- Name: CheckoutType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."CheckoutType" AS ENUM (
    'SELF',
    'STAFF',
    'AUTO'
);


--
-- Name: DurationUnit; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."DurationUnit" AS ENUM (
    'DAY',
    'MONTH'
);


--
-- Name: OrderStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."OrderStatus" AS ENUM (
    'PENDING',
    'PAID',
    'CANCELLED',
    'EXPIRED'
);


--
-- Name: PackageStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."PackageStatus" AS ENUM (
    'ACTIVE',
    'INACTIVE'
);


--
-- Name: PackageType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."PackageType" AS ENUM (
    'GYM',
    'PT'
);


--
-- Name: PaymentStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."PaymentStatus" AS ENUM (
    'PENDING',
    'SUCCESS',
    'FAILED'
);


--
-- Name: Role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Role" AS ENUM (
    'ADMIN',
    'STAFF',
    'TRAINER',
    'MEMBER'
);


--
-- Name: SubscriptionStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."SubscriptionStatus" AS ENUM (
    'ACTIVE',
    'EXPIRED',
    'CANCELLED'
);


--
-- Name: TrainerStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."TrainerStatus" AS ENUM (
    'ACTIVE',
    'INACTIVE'
);


--
-- Name: UserStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."UserStatus" AS ENUM (
    'ACTIVE',
    'LOCKED'
);


--
-- Name: immutable_unaccent(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.immutable_unaccent(text) RETURNS text
    LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
    AS $_$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $_$;




--
-- Name: appointments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.appointments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    subscription_id uuid NOT NULL,
    member_id uuid NOT NULL,
    trainer_id uuid NOT NULL,
    status public."AppointmentStatus" DEFAULT 'PENDING'::public."AppointmentStatus" NOT NULL,
    starts_at timestamp(6) with time zone NOT NULL,
    ends_at timestamp(6) with time zone NOT NULL,
    completed_by_user_id uuid,
    completed_at timestamp(6) with time zone,
    note text,
    CONSTRAINT appointments_valid_range CHECK ((ends_at > starts_at))
);


--
-- Name: check_ins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.check_ins (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    member_id uuid NOT NULL,
    subscription_id uuid NOT NULL,
    checked_in_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    checked_out_at timestamp(6) with time zone,
    checkout_type public."CheckoutType",
    checked_in_by_user_id uuid NOT NULL
);


--
-- Name: members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.members (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    member_code text NOT NULL
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    type text NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    target_type text,
    target_id uuid,
    is_read boolean DEFAULT false NOT NULL,
    dedup_key text,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    member_id uuid NOT NULL,
    package_id uuid NOT NULL,
    renewal_of_subscription_id uuid,
    price_snapshot integer NOT NULL,
    duration_value_snapshot integer NOT NULL,
    duration_unit_snapshot public."DurationUnit" NOT NULL,
    total_sessions_snapshot integer,
    session_minutes_snapshot integer,
    starts_on date NOT NULL,
    total integer NOT NULL,
    status public."OrderStatus" DEFAULT 'PENDING'::public."OrderStatus" NOT NULL,
    expires_at timestamp(6) with time zone NOT NULL,
    receipt_number text,
    paid_at timestamp(6) with time zone,
    created_by_user_id uuid NOT NULL,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT orders_total_nonneg CHECK (((total >= 0) AND (price_snapshot >= 0)))
);


--
-- Name: packages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.packages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    description text,
    type public."PackageType" NOT NULL,
    price integer NOT NULL,
    duration_value integer NOT NULL,
    duration_unit public."DurationUnit" NOT NULL,
    total_sessions integer,
    session_minutes integer,
    benefits text[] DEFAULT ARRAY[]::text[],
    status public."PackageStatus" DEFAULT 'ACTIVE'::public."PackageStatus" NOT NULL,
    CONSTRAINT packages_price_nonneg CHECK ((price >= 0)),
    CONSTRAINT packages_sessions_by_type CHECK ((((type = 'PT'::public."PackageType") AND (total_sessions > 0)) OR ((type = 'GYM'::public."PackageType") AND (total_sessions IS NULL))))
);


--
-- Name: payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    amount integer NOT NULL,
    status public."PaymentStatus" DEFAULT 'PENDING'::public."PaymentStatus" NOT NULL,
    confirmed_by_user_id uuid,
    paid_at timestamp(6) with time zone,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT payments_amount_nonneg CHECK ((amount >= 0))
);


--
-- Name: subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscriptions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    member_id uuid NOT NULL,
    package_id uuid NOT NULL,
    order_id uuid NOT NULL,
    package_name text NOT NULL,
    total_sessions integer,
    session_minutes integer,
    starts_on date NOT NULL,
    ends_on date NOT NULL,
    status public."SubscriptionStatus" DEFAULT 'ACTIVE'::public."SubscriptionStatus" NOT NULL,
    CONSTRAINT subscriptions_valid_range CHECK ((ends_on >= starts_on))
);


--
-- Name: trainers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.trainers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    specialties text[] DEFAULT ARRAY[]::text[],
    bio text,
    experience_years integer,
    status public."TrainerStatus" DEFAULT 'ACTIVE'::public."TrainerStatus" NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email text,
    phone text NOT NULL,
    password_hash text,
    full_name text NOT NULL,
    date_of_birth date,
    role public."Role" NOT NULL,
    status public."UserStatus" DEFAULT 'ACTIVE'::public."UserStatus" NOT NULL,
    shift text,
    token_version integer DEFAULT 0 NOT NULL,
    failed_login_count integer DEFAULT 0 NOT NULL,
    locked_until timestamp(6) with time zone,
    created_at timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: appointments appointments_no_overlap_member; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_no_overlap_member EXCLUDE USING gist (member_id WITH =, tstzrange(starts_at, ends_at, '[)'::text) WITH &&) WHERE ((status = 'CONFIRMED'::public."AppointmentStatus"));


--
-- Name: appointments appointments_no_overlap_trainer; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_no_overlap_trainer EXCLUDE USING gist (trainer_id WITH =, tstzrange(starts_at, ends_at, '[)'::text) WITH &&) WHERE ((status = 'CONFIRMED'::public."AppointmentStatus"));


--
-- Name: appointments appointments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_pkey PRIMARY KEY (id);


--
-- Name: check_ins check_ins_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.check_ins
    ADD CONSTRAINT check_ins_pkey PRIMARY KEY (id);


--
-- Name: members members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.members
    ADD CONSTRAINT members_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (id);


--
-- Name: packages packages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.packages
    ADD CONSTRAINT packages_pkey PRIMARY KEY (id);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- Name: subscriptions subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_pkey PRIMARY KEY (id);


--
-- Name: trainers trainers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trainers
    ADD CONSTRAINT trainers_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: appointments_member_id_starts_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX appointments_member_id_starts_at_idx ON public.appointments USING btree (member_id, starts_at);


--
-- Name: appointments_subscription_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX appointments_subscription_id_status_idx ON public.appointments USING btree (subscription_id, status);


--
-- Name: appointments_trainer_id_starts_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX appointments_trainer_id_starts_at_idx ON public.appointments USING btree (trainer_id, starts_at);


--
-- Name: check_ins_member_id_checked_in_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX check_ins_member_id_checked_in_at_idx ON public.check_ins USING btree (member_id, checked_in_at);


--
-- Name: check_ins_one_open_per_member; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX check_ins_one_open_per_member ON public.check_ins USING btree (member_id) WHERE (checked_out_at IS NULL);


--
-- Name: members_member_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX members_member_code_key ON public.members USING btree (member_code);


--
-- Name: members_user_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX members_user_id_key ON public.members USING btree (user_id);


--
-- Name: notifications_dedup_key_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX notifications_dedup_key_key ON public.notifications USING btree (dedup_key);


--
-- Name: notifications_user_id_is_read_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notifications_user_id_is_read_created_at_idx ON public.notifications USING btree (user_id, is_read, created_at);


--
-- Name: orders_member_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX orders_member_id_status_idx ON public.orders USING btree (member_id, status);


--
-- Name: orders_one_pending_per_member_package; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX orders_one_pending_per_member_package ON public.orders USING btree (member_id, package_id) WHERE (status = 'PENDING'::public."OrderStatus");


--
-- Name: orders_receipt_number_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX orders_receipt_number_key ON public.orders USING btree (receipt_number);


--
-- Name: orders_status_expires_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX orders_status_expires_at_idx ON public.orders USING btree (status, expires_at);


--
-- Name: orders_status_paid_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX orders_status_paid_at_idx ON public.orders USING btree (status, paid_at);


--
-- Name: payments_one_pending_per_order; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX payments_one_pending_per_order ON public.payments USING btree (order_id) WHERE (status = 'PENDING'::public."PaymentStatus");


--
-- Name: payments_one_success_per_order; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX payments_one_success_per_order ON public.payments USING btree (order_id) WHERE (status = 'SUCCESS'::public."PaymentStatus");


--
-- Name: payments_order_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX payments_order_id_idx ON public.payments USING btree (order_id);


--
-- Name: payments_status_paid_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX payments_status_paid_at_idx ON public.payments USING btree (status, paid_at);


--
-- Name: subscriptions_member_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX subscriptions_member_id_status_idx ON public.subscriptions USING btree (member_id, status);


--
-- Name: subscriptions_order_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX subscriptions_order_id_key ON public.subscriptions USING btree (order_id);


--
-- Name: trainers_user_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX trainers_user_id_key ON public.trainers USING btree (user_id);


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: users_full_name_search_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_full_name_search_idx ON public.users USING gin (public.immutable_unaccent(lower(full_name)) public.gin_trgm_ops);


--
-- Name: users_phone_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_phone_key ON public.users USING btree (phone);


--
-- Name: appointments appointments_completed_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_completed_by_user_id_fkey FOREIGN KEY (completed_by_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: appointments appointments_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: appointments appointments_subscription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES public.subscriptions(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: appointments appointments_trainer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_trainer_id_fkey FOREIGN KEY (trainer_id) REFERENCES public.trainers(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: check_ins check_ins_checked_in_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.check_ins
    ADD CONSTRAINT check_ins_checked_in_by_user_id_fkey FOREIGN KEY (checked_in_by_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: check_ins check_ins_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.check_ins
    ADD CONSTRAINT check_ins_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: check_ins check_ins_subscription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.check_ins
    ADD CONSTRAINT check_ins_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES public.subscriptions(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: members members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.members
    ADD CONSTRAINT members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: orders orders_created_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_created_by_user_id_fkey FOREIGN KEY (created_by_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: orders orders_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: orders orders_package_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_package_id_fkey FOREIGN KEY (package_id) REFERENCES public.packages(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: orders orders_renewal_of_subscription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_renewal_of_subscription_id_fkey FOREIGN KEY (renewal_of_subscription_id) REFERENCES public.subscriptions(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: payments payments_confirmed_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_confirmed_by_user_id_fkey FOREIGN KEY (confirmed_by_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: payments payments_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: subscriptions subscriptions_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: subscriptions subscriptions_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: subscriptions subscriptions_package_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_package_id_fkey FOREIGN KEY (package_id) REFERENCES public.packages(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: trainers trainers_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trainers
    ADD CONSTRAINT trainers_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--


