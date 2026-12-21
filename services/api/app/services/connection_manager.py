import json
import asyncio
from typing import Dict, List, Any
from fastapi import WebSocket

class CaseConnectionManager:
    def __init__(self):
        # case_id -> list of active WebSockets
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, case_id: str, websocket: WebSocket):
        await websocket.accept()
        if case_id not in self.active_connections:
            self.active_connections[case_id] = []
        self.active_connections[case_id].append(websocket)

    def disconnect(self, case_id: str, websocket: WebSocket):
        if case_id in self.active_connections:
            if websocket in self.active_connections[case_id]:
                self.active_connections[case_id].remove(websocket)
            if not self.active_connections[case_id]:
                del self.active_connections[case_id]

    async def broadcast_to_case(self, case_id: str, message: Dict[str, Any]):
        if case_id in self.active_connections:
            serialized = json.dumps(message)
            dead_sockets = []
            for connection in self.active_connections[case_id]:
                try:
                    await connection.send_text(serialized)
                except Exception:
                    dead_sockets.append(connection)
            for dead in dead_sockets:
                self.disconnect(case_id, dead)

ws_manager = CaseConnectionManager()
