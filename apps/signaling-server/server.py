import asyncio
import os
from datetime import datetime, timezone
from urllib.parse import parse_qs

import socketio
from aiohttp import web
from supabase import Client, create_client

SUPABASE_URL = os.getenv('SUPABASE_URL')
SUPABASE_KEY = os.getenv('SUPABASE_SERVICE_ROLE_KEY')
ALLOWED_ORIGINS = [origin.strip() for origin in os.getenv(
    'SIGNALING_ALLOWED_ORIGINS',
    'https://suse-df-web-web.vercel.app,http://localhost:5173'
).split(',') if origin.strip()]

if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError('SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórios')

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
sio = socketio.AsyncServer(async_mode='aiohttp', cors_allowed_origins=ALLOWED_ORIGINS)
app = web.Application()
sio.attach(app)

# Metadados efémeros da ligação. A autorização real vem da tabela audio_sessions.
client_sessions = {}


def query_params(environ):
    raw = environ.get('QUERY_STRING', '')
    parsed = parse_qs(raw)
    return {key: values[0] for key, values in parsed.items() if values}


def valid_session(session_id, session_token, occurrence_id):
    if not session_id or not session_token or not occurrence_id:
        return False
    result = supabase.table('audio_sessions').select(
        'id, occurrence_id, session_token, expires_at, is_active'
    ).eq('id', session_id).eq('session_token', session_token).eq(
        'occurrence_id', occurrence_id
    ).eq('is_active', True).maybe_single().execute()
    row = result.data
    if not row:
        return False
    expires_at = row.get('expires_at')
    if not expires_at:
        return False
    expires = datetime.fromisoformat(expires_at.replace('Z', '+00:00'))
    return expires > datetime.now(timezone.utc)


async def is_authorized(sid, data=None):
    session = client_sessions.get(sid)
    if not session:
        return None
    payload = data or {}
    if payload.get('room') and payload['room'] != session['occurrence_id']:
        return None
    return session


@sio.event
async def connect(sid, environ, auth=None):
    params = query_params(environ)
    auth = auth or {}
    occurrence_id = params.get('occurrence_id') or auth.get('occurrence_id')
    session_id = params.get('session_id') or auth.get('session_id')
    session_token = params.get('session_token') or auth.get('session_token')

    try:
        authorized = await asyncio.to_thread(valid_session, session_id, session_token, occurrence_id)
    except Exception as error:
        print(f'[Auth] erro ao validar sessão: {error}')
        authorized = False

    if not authorized:
        print(f'[Auth] ligação rejeitada: {sid}')
        return False

    client_sessions[sid] = {
        'occurrence_id': occurrence_id,
        'session_id': session_id,
        'session_token': session_token,
        'joined': False,
    }
    print(f'[Auth] ligação autorizada: {sid} / ocorrência {occurrence_id}')
    return True


@sio.event
async def join_room(sid, data):
    session = await is_authorized(sid, data)
    if not session or data.get('session_id') != session['session_id'] or data.get('session_token') != session['session_token']:
        await sio.emit('signaling_error', {'code': 'UNAUTHORIZED_ROOM'}, room=sid)
        return
    room = session['occurrence_id']
    sio.enter_room(sid, room)
    session['joined'] = True
    await sio.emit('room_joined', {'room': room}, room=sid)


async def relay(event, sid, data):
    session = await is_authorized(sid, data)
    if not session or not session['joined'] or data.get('room') != session['occurrence_id']:
        await sio.emit('signaling_error', {'code': 'UNAUTHORIZED_RELAY'}, room=sid)
        return
    await sio.emit(event, data, room=session['occurrence_id'], skip_sid=sid)


@sio.event
async def offer(sid, data):
    await relay('offer', sid, data)


@sio.event
async def answer(sid, data):
    await relay('answer', sid, data)


@sio.event
async def candidate(sid, data):
    await relay('candidate', sid, data)


@sio.event
async def disconnect(sid):
    client_sessions.pop(sid, None)
    print(f'[Signaling] ligação encerrada: {sid}')


async def health_check(request):
    return web.Response(text='Signaling Server OK')


app.router.add_get('/', health_check)

if __name__ == '__main__':
    web.run_app(app, port=int(os.getenv('PORT', 8000)))
