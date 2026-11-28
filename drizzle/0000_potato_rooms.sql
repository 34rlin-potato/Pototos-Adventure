CREATE TABLE potato_rooms (
  code TEXT PRIMARY KEY NOT NULL,
  host_token TEXT NOT NULL,
  guest_token TEXT,
  host_seen INTEGER NOT NULL,
  guest_seen INTEGER NOT NULL DEFAULT 0,
  host_pose TEXT,
  guest_pose TEXT,
  started INTEGER NOT NULL DEFAULT 0,
  crystals INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX potato_rooms_expiration ON potato_rooms (expires_at);
