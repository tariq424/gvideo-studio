"""Startup script: run the 'MCP for Blender' addon bridge on port 9877 for this session.

Usage: blender <file.blend> --python tools/start_mcp_9877.py
Does not change saved preferences (addon enabled with default_set=False).
"""
import sys
import addon_utils
import bpy

PORT = 9877
MODULE = "addon"  # "MCP for Blender" v2.0, matches mcp-for-blender 2.3.0


def start():
    scene = bpy.context.scene
    if scene is None:
        return 0.5
    mod = sys.modules.get(MODULE)
    if mod is None:
        mod = addon_utils.enable(MODULE, default_set=False)
    if mod is None or not hasattr(bpy.types.Scene, "blendermcp_port"):
        print("POC: MCP for Blender addon not available")
        return None
    srv = getattr(bpy.types, "blendermcp_server", None)
    if srv is not None and srv.running and srv.port != PORT:
        srv.stop()
    scene.blendermcp_port = PORT
    scene.blendermcp_auto_start_server = True
    mod._blendermcp_ensure_server_running()
    srv = getattr(bpy.types, "blendermcp_server", None)
    ok = bool(srv and srv.running and srv.port == PORT)
    print(f"POC: MCP bridge on {PORT}: {'RUNNING' if ok else 'NOT RUNNING'}")
    return None if ok else 1.0


bpy.app.timers.register(start, first_interval=2.0)
