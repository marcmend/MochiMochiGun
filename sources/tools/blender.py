"""Vérification indépendante des GLB et scènes de travail Blender.
blender -b --factory-startup --disable-autoexec --python-exit-code 1 --python tools/blender.py
"""
from pathlib import Path
import hashlib
import json
import math
import os
import sys
import tempfile

import bpy

SOURCE = Path(__file__).resolve().parents[1]
ASSETS = SOURCE.parent / 'assets'
OUT = SOURCE / 'art' / 'blender'
CACHE = SOURCE.parent / '.cache' / 'art' / 'blender'
OUT.mkdir(exist_ok=True, parents=True)
CACHE.mkdir(exist_ok=True, parents=True)
CAT = ASSETS / 'moshi/3d/moshi.glb'
CAT_CLIPS = {'idle', 'watch', 'laugh', 'sleep', 'punch', 'angry', 'eat', 'ears_unfold', 'paw_down', 'announce', 'stamp'}
records = {a['path']: a for a in json.loads((ASSETS / 'manifest.json').read_text())['assets'] if a['type']=='model'}


def collection(name):
    result = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(result)
    return result


def group_from_glb(fn, group):
    before = set(bpy.data.objects.keys())
    actions = set(bpy.data.actions.keys())
    status = bpy.ops.import_scene.gltf(filepath=str(fn))
    assert status == {'FINISHED'}
    added = set(bpy.data.actions.keys()) - actions
    meta = records[fn.relative_to(ASSETS).as_posix()]
    assert added == set(meta['clips']), added
    count, meshes = 0, 0
    for ob in list(bpy.data.objects):
        if ob.name in before or any(c.name.startswith('glTF_not_exported') for c in ob.users_collection):
            continue
        if ob.type == 'MESH':
            assert len(ob.data.color_attributes) == 1
            count += len(ob.data.loop_triangles)
            meshes += 1
        for parent in list(ob.users_collection):
            parent.objects.unlink(ob)
        group.objects.link(ob)
    assert count == meta['triangles'], (fn, count)
    for n in added:
        bpy.data.actions[n].use_fake_user = True
    return {'path': meta['path'], 'sourceSHA256': meta['sha256'], 'triangles': count, 'meshes': meshes, 'clips': sorted(added)}


def plane(file, distance, group):
    w, h = 8.407, 3.603
    name = 'Ciel' if file.stem == 'sky' else 'Horizon'
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(-w, distance, -h), (w, distance, -h), (w, distance, h), (-w, distance, h)], [], [(0, 1, 2, 3)])
    mesh.update()
    uv = mesh.uv_layers.new(name='UVMap')
    for loop, value in zip(mesh.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[loop.index].uv = value
    obj = bpy.data.objects.new(name, mesh)
    group.objects.link(obj)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(str(file))
    tex.image.pack()
    tex.image.filepath = '//' + file.name
    tex.location = (-600, 35)
    emit = nt.nodes.new('ShaderNodeEmission')
    emit.location = (-220, 230)
    trans = nt.nodes.new('ShaderNodeBsdfTransparent')
    trans.location = (-220, -60)
    mixed = nt.nodes.new('ShaderNodeMixShader')
    mixed.location = (70, 180)
    nt.links.new(tex.outputs['Color'], emit.inputs['Color'])
    nt.links.new(tex.outputs['Alpha'], mixed.inputs[0])
    nt.links.new(trans.outputs[0], mixed.inputs[1])
    nt.links.new(emit.outputs[0], mixed.inputs[2])
    target = nt.nodes.new('ShaderNodeOutputMaterial')
    target.location = (320, 180)
    nt.links.new(mixed.outputs[0], target.inputs['Surface'])
    mesh.materials.append(mat)
    obj.hide_select = True


def set_scene(s, is_mascot, clip, studio):
    s.frame_start = 0
    s.frame_end = max(1, round(bpy.data.actions[clip].frame_range[1])-1)
    s.frame_set(0)
    s.render.resolution_percentage = 100
    s.render.resolution_x = 1024 if is_mascot else 1680
    s.render.resolution_y = 1024 if is_mascot else 720
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.render.film_transparent = True
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = 16
    s.cycles.max_bounces = 1
    s.cycles.use_denoising = False
    s.cycles.preview_samples = 5
    s.view_settings.view_transform = 'Standard'
    s.view_settings.look = 'None'
    cam = bpy.data.cameras.new('Caméra de jeu')
    cam.type = 'ORTHO'
    cam.sensor_fit = 'VERTICAL'
    cam.ortho_scale = 3.36 if is_mascot else 7.2
    cam.passepartout_alpha = 1
    obj = bpy.data.objects.new('Caméra de jeu', cam)
    studio.objects.link(obj)
    obj.location = (0, -20, 1.25 if is_mascot else 0)
    obj.rotation_euler = (math.pi / 2, 0, 0)
    s.camera = obj
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = None
    for a in bpy.context.screen.areas:
        if a.type != 'VIEW_3D':
            continue
        v = a.spaces.active
        v.overlay.show_overlays = False
        v.shading.type = 'MATERIAL'
        v.region_3d.view_perspective = 'CAMERA'
        v.region_3d.view_camera_zoom = 11
        v.region_3d.view_camera_offset = (0, 0)
        v.show_region_ui = False
        v.show_region_toolbar = False


def complete_actions(rig, s):
    """Conserver les valeurs de repos quand on passe d'une action à une autre."""
    actions = [bpy.data.actions[n] for n in sorted(CAT_CLIPS)]
    groups = [a.layers[0].strips[0].channelbag(a.slots[0]) for a in actions]
    paths = sorted({(f.data_path, f.array_index) for b in groups for f in b.fcurves})
    data = rig.animation_data
    data.action = bpy.data.actions['idle']
    data.action_slot = data.action.slots[0]
    s.frame_set(0)
    neutral = {(p, i): rig.path_resolve(p)[i] for p, i in paths}
    for group in groups:
        keyed = {(f.data_path, f.array_index) for f in group.fcurves}
        for (p, i), value in neutral.items():
            if (p, i) in keyed:
                continue
            curve = group.fcurves.new(p, index=i)
            curve.keyframe_points.insert(0, value).interpolation = 'CONSTANT'
            curve.update()
        assert len(group.fcurves) == len(paths)
    return len(paths)


def verify_pose(rig, s):
    tracks = rig.animation_data
    values = {}
    targets = {}

    def pose(name, ratio):
        action = bpy.data.actions[name]
        tracks.action = action
        tracks.action_slot = action.slots[0]
        frame = ratio * action.frame_range[1]
        s.frame_set(int(frame), subframe=frame-int(frame))
        return tuple(round(value, 6) for b in rig.pose.bones for r in b.matrix for value in r)

    for name in sorted(CAT_CLIPS):
        snapshots = [pose(name, t) for t in (0, .17, .37, .53, .71, .91)]
        targets[name] = snapshots[2]
        values[name] = len(set(snapshots))
        assert values[name] > 1, name
    transitions = 0
    for previous in targets:
        for name, reference in targets.items():
            if previous == name:
                continue
            pose(previous, .53)
            assert pose(name, .37) == reference, (previous, name)
            transitions += 1
    pose('idle', 0)
    for name, expected in [('Gunbai', 1), ('Hanko', .001), ('Nigiri', .001), ('Mouth', .02)]:
        assert all(abs(n - expected) < .00001 for n in rig.pose.bones[name].scale), name
    return values, transitions


def export(fn):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    mascot = fn == CAT
    key = 'moshi' if mascot else fn.parent.name
    s.name = key
    s.render.fps = 30
    if not mascot:
        scenery = collection('01 · Décor du jeu')
        result = group_from_glb(fn, scenery)
        config = json.loads(fn.with_name('scene.json').read_text())
        anchor = bpy.data.objects[config['moshi']['node']]
        assert anchor.type == 'EMPTY' and not anchor.children
        anchor.empty_display_size = 0.3
        clip = result['clips'][0]
    cast = collection('Moshi · Animations' if mascot else '02 · Moshi en situation')
    info = group_from_glb(CAT, cast)
    if mascot:
        result = info
        clip = 'idle'
    rig = next(ob for ob in cast.objects if ob.type=='ARMATURE')
    assert len(rig.data.bones) == 20
    assert set(info['clips']) == CAT_CLIPS
    result['rigJoints'] = len(rig.data.bones)
    result['channelsPerAction'] = complete_actions(rig, s)
    if not mascot:
        bpy.context.view_layer.update()
        rig.location = anchor.matrix_world.translation.copy()
        rig.scale = (config['moshi']['scale'],)*3
        result['anchor'] = anchor.name
        layers = collection('03 · Repères 2D')
        plane(fn.with_name('sky.png'), 11, layers)
        plane(fn.with_name('bg_far.png'), 10, layers)
    set_scene(s, mascot, clip, collection('Cadrage'))
    info = bpy.data.texts.new('Mode d’emploi')
    info.write('Moshi Moshi Gun · ' + key + '\n\nLa vue caméra montre la composition. F12 lance le rendu toon. Activer les superpositions pour afficher le squelette.\n')
    info.write('Pour changer de pose, choisir l’armature Moshi puis une action dans l’éditeur d’actions. Les onze animations sont conservées dans ce fichier.\n')
    if not mascot:
        info.write('La caméra garde la hauteur de 7,2. Pour cadrer en 16:9 remplacer la largeur de sortie 1680 par 1280. Les images du ciel et du lointain sont incluses.\n')
        info.write('Seule la collection 01 correspond au GLB de décor. Les références et le personnage sont isolés. MOSHI_SPOT reste un repère vide.\n')
    target = OUT / (key+'.blend')
    with tempfile.TemporaryDirectory(dir=CACHE) as folder:
        tmp = Path(folder) / target.name
        bpy.ops.wm.save_as_mainfile(filepath=str(tmp), compress=True, relative_remap=False)
        os.replace(tmp, target)
    # Recharger la copie définitive pour vérifier aussi le travail sauvegardé.
    bpy.ops.wm.open_mainfile(filepath=str(target), load_ui=False, use_scripts=False)
    s = bpy.context.scene
    assert s.camera.data.type == 'ORTHO'
    assert all(c in bpy.data.actions for c in CAT_CLIPS)
    rig = next(ob for ob in s.objects if ob.type=='ARMATURE')
    result['distinctSampledPoses'], result['transitions'] = verify_pose(rig, s)
    if not mascot:
        assert not bpy.data.objects['MOSHI_SPOT'].children
        assert len([im for im in bpy.data.images if im.packed_file]) == 2
        action = bpy.data.actions[clip]
        sets = set()
        for ratio in (0, .15, .41, .70, .83):
            s.frame_set(round(action.frame_range[1]*ratio))
            sets.add(tuple(round(v, 6) for ob in bpy.data.collections['01 · Décor du jeu'].objects for r in ob.matrix_world for v in r))
        assert len(sets)>1
        result['ambientSamples'] = len(sets)
    result['blend'] = target.relative_to(SOURCE).as_posix()
    result['sha256'] = hashlib.sha256(target.read_bytes()).hexdigest()
    result['bytes'] = target.stat().st_size
    s.frame_set(8)
    s.render.resolution_percentage = 50
    s.render.filepath = str(CACHE / (key+'.png'))
    bpy.ops.render.render(write_still=True)
    print('VÉRIFIÉ', result, flush=True)
    return result


entries = []
for k in [CAT, *sorted((ASSETS / 'arenas').glob('*/scene.glb'))]:
    if '--' in sys.argv and k.parent.name not in sys.argv[sys.argv.index('--')+1:]:
        continue
    entries.append(export(k))
if len(entries) == 5:
    dest = SOURCE / 'reports' / 'blender.json'
    dest.write_text(json.dumps({'blender':bpy.app.version_string,'files':entries}, ensure_ascii=False, indent=2)+'\n')
