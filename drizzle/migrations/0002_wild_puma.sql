ALTER TABLE "agent_settings" ADD COLUMN "voice_language" text DEFAULT 'auto' NOT NULL;--> statement-breakpoint
ALTER TABLE "agent_settings" ADD COLUMN "voice_auto_send" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "agent_settings" ADD COLUMN "voice_tts_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "agent_settings" ADD COLUMN "voice_style" text DEFAULT 'indian-neutral' NOT NULL;