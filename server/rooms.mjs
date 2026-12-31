const ROOM_LIFETIME = 15 * 60 * 1000;
const PLAYER_TIMEOUT = 30 * 1000;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;
const TOKEN_PATTERN = /^[0-9a-f-]{36}$/;

function response(body, status = 200) {
  return Response.json(body, {status, headers: {'Cache-Control': 'no-store'}});
}

function error(message, status) {
  return response({error: message}, status);
}

function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, value => CODE_ALPHABET[value % CODE_ALPHABET.length]).join('');
}

function roomView(row, seat, now) {
  const other = seat === 'host' ? 'guest' : 'host';
  const present = row[other+'_seen'] > now - PLAYER_TIMEOUT;
  const pose = present && row[other+'_pose'];
  return {mode:JSON.parse(row.host_wire||'{}').mode==='arena'?'arena':'adventure',code: row.code, seat, ready: present, started: Boolean(row.started), hostLeft: row.host_seen === 0,
    crystals: row.crystals, defeated: row.defeated, peer: pose ? JSON.parse(pose) : null,
    peerAt: pose ? row[other+'_seen'] : null, serverTime: now,
    wire: present && row[other+'_wire'] ? JSON.parse(row[other+'_wire']) : null,
    signal: present && row[other+'_signal'] ? JSON.parse(row[other+'_signal']) : null};
}

function validPose(pose) {
  if (!pose || typeof pose !== 'object') return null;
  const bounds = {x: 1700, y: 1600, z: 1700, angle: 7, walkPhase: 7, walkBlend: 1, shieldPose: 1, swing: .45, vx: 20, vy: 260, vz: 20};
  const clean = {};
  for (const [key, limit] of Object.entries(bounds)) {
    if (pose[key] == null && ['vx','vy','vz'].includes(key)) {clean[key]=0;continue;}
    if (!Number.isFinite(pose[key]) || Math.abs(pose[key]) > limit) return null;
    clean[key] = pose[key];
  }
  clean.area = ['world', 'waterfall', 'bramble', 'trial', 'well', 'arena'].includes(pose.area) ? pose.area : 'world';
  clean.parryAnimation = Number.isFinite(pose.parryAnimation) ? Math.max(0, Math.min(.18, pose.parryAnimation)) : 0;
  clean.inv = Number.isFinite(pose.inv) ? Math.max(0,Math.min(1,pose.inv)) : 0;
  clean.landing = Number.isFinite(pose.landing) ? Math.max(0,Math.min(1,pose.landing)) : 0;
  clean.climbing = Boolean(pose.climbing);
  clean.climbPitch = Number.isFinite(pose.climbPitch) ? Math.max(-.3,Math.min(.7,pose.climbPitch)) : 0;
  clean.mantling = Boolean(pose.mantling);
  clean.mantleProgress = Number.isFinite(pose.mantleProgress) ? Math.max(0,Math.min(1,pose.mantleProgress)) : 0;
  clean.climbPhase = Number.isFinite(pose.climbPhase) ? Math.max(0, Math.min(100000, pose.climbPhase)) : 0;
  clean.climbMoving = Boolean(pose.climbMoving);
  clean.climbSlip = Number.isFinite(pose.climbSlip) ? Math.max(0,Math.min(.34,pose.climbSlip)) : 0;
  clean.climbSlipStyle = Number.isInteger(pose.climbSlipStyle) ? Math.max(0,Math.min(2,pose.climbSlipStyle)) : 0;
  clean.stamina = Number.isFinite(pose.stamina) ? Math.max(0, Math.min(100, pose.stamina)) : 100;
  clean.staminaExhausted = pose.staminaExhausted === true;
  clean.sprinting = pose.sprinting === true && !clean.staminaExhausted && clean.stamina > 0;
  clean.gliding = Boolean(pose.gliding);
  clean.debugFlying = pose.debugFlying === true && clean.area !== 'arena';
  clean.cosmetic = ['classic','sunny','moon','bloom','royal'].includes(pose.cosmetic) ? pose.cosmetic : 'classic';
  clean.emote = ['wave','cheer','twirl'].includes(pose.emote) ? pose.emote : null;
  clean.pvpStun = Number.isFinite(pose.pvpStun) ? Math.max(0, Math.min(.9, pose.pvpStun)) : 0;
  clean.maxHP = Number.isFinite(pose.maxHP) ? Math.max(1, Math.min(10000, pose.maxHP)) : 5;
  clean.hp = Number.isFinite(pose.hp) ? Math.max(0, Math.min(clean.maxHP, pose.hp)) : 5;
  clean.epoch = Number.isSafeInteger(pose.epoch) ? pose.epoch : 0;
  clean.alive = pose.alive !== false;
  clean.dashing = Boolean(pose.dashing);
  clean.grounded = Boolean(pose.grounded);
  clean.swimming = Boolean(pose.swimming);
  clean.attackType = ['backstab', 'mace', 'punch'].includes(pose.attackType) ? pose.attackType : 'jab';
  clean.sprintStrike = pose.sprintStrike === true;
  clean.weaponId = ['sword','stoneSword','steelSword','goldSword','refinedSword'].includes(pose.weaponId) ? pose.weaponId : null;
  clean.weapon = ['potato','egg','staminaDrink','wood','stone','iron','stick', 'sword', 'mace', 'bow', 'meat', 'potion', 'cobweb', 'enderPearl', 'windCharge', 'spawnEgg'].includes(pose.weapon) ? pose.weapon : null;
  clean.offhand = ['potato','egg','staminaDrink','wood','stone','iron','stick','shield','sword','mace','bow','meat','potion','cobweb','enderPearl','windCharge','spawnEgg','arrow','helmet','chest','legs','boots'].includes(pose.offhand) ? pose.offhand : pose.shield ? 'shield' : null;
  clean.offhandId = ['sword','stoneSword','steelSword','goldSword','refinedSword'].includes(pose.offhandId) ? pose.offhandId : null;
  clean.shield = clean.offhand === 'shield';
  clean.armor = Array.isArray(pose.armor) ? pose.armor.slice(0,4).map(id => typeof id === 'string' ? id.slice(0,16) : null) : [];
  clean.bowPower = Number.isFinite(pose.bowPower) ? Math.max(0,Math.min(1,pose.bowPower)) : 0;
  return clean;
}

function validCandidates(input) {
  if (!Array.isArray(input)) return [];
  return input.slice(0,20).filter(entry => typeof entry?.candidate === 'string' && entry.candidate.length <= 1024)
    .map(({candidate,sdpMid,sdpMLineIndex,usernameFragment}) => ({
      candidate, sdpMid: typeof sdpMid === 'string' ? sdpMid.slice(0,32) : null,
      sdpMLineIndex: Number.isInteger(sdpMLineIndex) ? sdpMLineIndex : null,
      usernameFragment: typeof usernameFragment === 'string' ? usernameFragment.slice(0,64) : null
    }));
}

async function createRoom(db, now, mode) {
  await db.prepare('DELETE FROM potato_rooms WHERE code IN (SELECT code FROM potato_rooms WHERE expires_at <= ? LIMIT 50)').bind(now).run();
  const token = crypto.randomUUID();
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newCode();
    const row = await db.prepare(
      'INSERT INTO potato_rooms (code, host_token, host_seen, expires_at, host_wire) VALUES (?, ?, ?, ?, ?) ON CONFLICT(code) DO NOTHING RETURNING *'
    ).bind(code, token, now, now + ROOM_LIFETIME,JSON.stringify({mode,t:0})).first();
    if (row) return response({...roomView(row, 'host', now), token});
  }
  return error('Could not reserve a room code. Try again.', 503);
}

async function roomRequest(request, db, action) {
  if (request.method !== 'POST') return error('Use POST for room requests.', 405);
  if (!db) return error('Room service is unavailable.', 503);
  const now = Date.now();
  let input;
  try { input = await request.json(); } catch { return error('Invalid room request.', 400); }
  if(action==='create')return createRoom(db,now,input?.mode==='arena'?'arena':'adventure');
  if (!input || typeof input.code !== 'string' || !CODE_PATTERN.test(input.code)) {
    return error('Enter a valid six-character room code.', 400);
  }
  const {code} = input;
  if (action === 'join') {
    const token = crypto.randomUUID();
    const row = await db.prepare(
      'UPDATE potato_rooms SET guest_token=?, guest_seen=?, guest_pose=NULL, guest_wire=NULL, guest_signal=NULL, expires_at=? WHERE code=? AND expires_at>? AND host_seen>? AND started=0 AND (guest_token IS NULL OR guest_seen<=?) RETURNING *'
    ).bind(token, now, now+ROOM_LIFETIME, code, now, now-PLAYER_TIMEOUT, now-PLAYER_TIMEOUT).first();
    return row ? response({...roomView(row, 'guest', now), token}) :
      error('Room is full, already playing, or closed. Ask for a new code.', 409);
  }
  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '');
  if (!token || !TOKEN_PATTERN.test(token)) return error('Room session required.', 401);
  const seat = input.seat;
  if (seat !== 'host' && seat !== 'guest') return error('Invalid room session.', 400);
  if (action === 'leave') {
    await db.prepare(`UPDATE potato_rooms SET ${seat}_seen=0, ${seat}_pose=NULL, ${seat}_wire=NULL, ${seat}_signal=NULL WHERE code=? AND ${seat}_token=?`)
      .bind(code, token).run();
    return response({left: true});
  }
  if (action === 'start') {
    if (seat !== 'host') return error('The host starts the game.', 403);
    const row = await db.prepare(
      'UPDATE potato_rooms SET started=1, host_seen=?, expires_at=? WHERE code=? AND host_token=? AND host_seen>0 AND guest_seen>? AND expires_at>? RETURNING *'
    ).bind(now, now+ROOM_LIFETIME, code, token, now-PLAYER_TIMEOUT, now).first();
    return row ? response(roomView(row, seat, now)) : error('Wait for a friend to join first.', 409);
  }
  if (action === 'pulse') {
    const pose = validPose(input.pose);
    const stamp = Number.isFinite(input.wire?.t)&&input.wire.t>=0 ? input.wire.t : null;
    const wire = stamp === null ? null : JSON.stringify({...input.wire, pose});
    if (wire && wire.length > 45000) return error('Room update is too large.', 400);
    const signal = input.signal?.type === (seat === 'host' ? 'offer' : 'answer') &&
      typeof input.signal.sdp === 'string' && input.signal.sdp.length < 18000
      ? JSON.stringify({type: input.signal.type, sdp: input.signal.sdp,
          candidates: validCandidates(input.signal.candidates)}) : null;
    const crystals = Number.isInteger(input.crystals) ? input.crystals & 31 : 0;
    const defeated = Number.isInteger(input.defeated) ? input.defeated & 0x7fffffff : 0;
    const newer = `COALESCE(json_extract(${seat}_wire,'$.t'),-1)<=COALESCE(?10,-1)`;
    const row = await db.prepare(
      `UPDATE potato_rooms SET
        ${seat}_seen=MAX(${seat}_seen,?1),
        ${seat}_pose=CASE WHEN ${newer} THEN ?2 ELSE ${seat}_pose END,
        ${seat}_wire=CASE WHEN ${newer} THEN ?3 ELSE ${seat}_wire END,
        ${seat}_signal=CASE WHEN ${newer} THEN COALESCE(?4,${seat}_signal) ELSE ${seat}_signal END,
        expires_at=MAX(expires_at,?5),
        crystals=crystals | CASE WHEN started=1 THEN ?6 ELSE 0 END,
        defeated=defeated | CASE WHEN started=1 THEN ?7 ELSE 0 END
        WHERE code=?8 AND ${seat}_token=?9 AND ${seat}_seen>0 AND expires_at>?1 RETURNING *`
    ).bind(now, pose ? JSON.stringify(pose) : null, wire, signal, now+ROOM_LIFETIME, crystals, defeated, code, token, stamp).first();
    return row ? response(roomView(row, seat, now)) : error('This room has closed.', 410);
  }
  return error('Room action not found.', 404);
}

export default {
  async fetch(request, env) {
    const {pathname} = new URL(request.url);
    if (pathname === '/') return new Response(gamePage, {headers: {'Content-Type': 'text/html; charset=utf-8'}});
    if (!pathname.startsWith('/api/rooms/')) return new Response('Not found', {status: 404});
    try {
      return await roomRequest(request, env.DB, pathname.slice('/api/rooms/'.length));
    } catch (cause) {
      console.error('Room request failed', cause.message);
      return error('Room service could not respond. Try again.', 503);
    }
  }
};
