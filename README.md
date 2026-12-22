# Magical Hello

A personalized, live Santa conversation for children. Families buy a $9.99 Santa Pass, receive a secret code, and wait for Santa. A gift card can cover the call.

## Run it

```bash
npm install
npm run dev
```

Open the local URL Next prints. The home page starts the preview journey. No card is charged, and no Santa session is opened.

## Launch providers

- LemonSlice Hosted Pipeline: Santa’s video, lip sync, speech recognition, conversation, and voice. The server calls `POST /api/liveai/rooms` with the Santa `agent_id` only after `LEMONSLICE_API_KEY` and `LEMONSLICE_AGENT_ID` are set. The browser joins the returned Daily room. The API key stays on the server.
- Stripe: hosted Checkout for the $9.99 Santa Pass. The server creates the session after `STRIPE_SECRET_KEY` is set. The Santa Pass code is created only after the webhook confirms payment.
- Gift cards: staff can make a `GIFT-` code in `/admin`. A family can enter that code on the payment page. The total goes to zero, and a separate `HELLO-` Santa Pass code is created.
- Supabase: planned home for codes, appointments, and session records.
- Email: Brevo sends the Santa Pass code, and can send a gift card. Set `BREVO_API_KEY` and `EMAIL_FROM` after the sender is verified.

OpenAI and ElevenLabs are not launch dependencies. Personality and voice are configured on the LemonSlice avatar. See the prompt in `lib/lemonslice/personality.ts`.

A visit is completed only when LemonSlice reports `COMPLETED`.

## What to edit

The pass price, visit length, simultaneous visits, and arrival window live in `lib/config.ts`. Planning rates for LemonSlice Starter live in `lib/provider-costs.ts` and can be edited in `/admin` after staff sign-in.

No domain or support inbox was configured in the project. Set `NEXT_PUBLIC_SITE_URL` and confirm `supportEmail` before launch.

## Still needs approval

Live Stripe charges need a finished Stripe account and live keys. Brevo needs a verified sender and API key. A public site URL and hosting are still needed before families can use this outside this machine.
