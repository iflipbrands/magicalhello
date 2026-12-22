# Magical Hello

A personalized, live Santa conversation for children. Families buy a $9.99 Santa Pass, activate it on one device, and join a scheduled visit.

## Run it

```bash
npm install
npm run dev
```

Open the local URL Next prints. The home page starts the preview journey. No card is charged, and no Santa session is opened.

## Launch providers

- LemonSlice Hosted Pipeline: Santa’s video, lip sync, speech recognition, conversation, and voice. The server calls `POST /api/liveai/rooms` with the Santa `agent_id` only after `LEMONSLICE_API_KEY` and `LEMONSLICE_AGENT_ID` are set. The browser joins the returned Daily room. The API key stays on the server.
- Stripe: Checkout for the Santa Pass, prepared and not called.
- Supabase: planned home for codes, appointments, and session records.
- Email: one confirmation with the activation link and QR code. The vendor is not chosen.

OpenAI and ElevenLabs are not launch dependencies. Personality and voice are configured on the LemonSlice avatar. See the prompt in `lib/lemonslice/personality.ts`.

A visit is completed only when LemonSlice reports `COMPLETED`.

## What to edit

The pass price, visit length, simultaneous visits, and arrival window live in `lib/config.ts`. Planning rates for LemonSlice Starter live in `lib/provider-costs.ts` and can be edited in the internal `/admin` page. That page is not authenticated. Do not deploy it as the live admin.

No domain or support inbox was configured in the project. Set `NEXT_PUBLIC_SITE_URL` and confirm `supportEmail` before launch.

## Still needs approval

A LemonSlice Starter plan, the Santa avatar and agent id, a Stripe secret key, a Supabase project, and an email provider. None of those are activated from this repository.
