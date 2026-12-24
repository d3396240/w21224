import os
import math
import bpy
import bmesh

OUTPUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "models"))
os.makedirs(OUTPUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(name, base_color, roughness=0.6, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


def export_glb(filename):
    filepath = os.path.join(OUTPUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
    )
    print(f"Exported: {filepath}")


def build_tea_basket():
    clear_scene()
    bamboo_light = make_material("BambooLight", (0.76, 0.58, 0.36), roughness=0.65)
    bamboo_dark = make_material("BambooDark", (0.52, 0.36, 0.20), roughness=0.7)

    # Outer tapered basket body
    bpy.ops.mesh.primitive_cone_add(
        vertices=28,
        radius1=0.58,
        radius2=0.82,
        depth=0.68,
        location=(0, 0, 0.34),
    )
    body = bpy.context.active_object
    body.name = "BasketBody"
    body.data.materials.append(bamboo_light)

    # Hollow interior dark recess (slightly smaller cone on top)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=28,
        radius=0.73,
        depth=0.06,
        location=(0, 0, 0.66),
    )
    inner = bpy.context.active_object
    inner.name = "BasketInner"
    inner.data.materials.append(bamboo_dark)

    # Woven rim torus
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.80,
        minor_radius=0.065,
        major_segments=32,
        minor_segments=12,
        location=(0, 0, 0.68),
    )
    rim = bpy.context.active_object
    rim.name = "BasketRim"
    rim.data.materials.append(bamboo_dark)

    # Middle decorative woven band
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.70,
        minor_radius=0.03,
        major_segments=32,
        minor_segments=10,
        location=(0, 0, 0.36),
    )
    band = bpy.context.active_object
    band.name = "BasketBand"
    band.data.materials.append(bamboo_dark)

    # Smooth shading
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            for poly in obj.data.polygons:
                poly.use_smooth = True

    export_glb("tea_basket.glb")


def build_leaf(filename, color, curl=0.08, roughness=0.45):
    clear_scene()
    mat = make_material("LeafMat", color, roughness=roughness)
    stem_mat = make_material("StemMat", (color[0] * 0.7, color[1] * 0.7, color[2] * 0.7), roughness=0.65)

    # Create stylized organic leaf mesh using bmesh
    mesh = bpy.data.meshes.new("LeafMesh")
    obj = bpy.data.objects.new("Leaf", mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    rings = 8
    length = 0.72
    max_width = 0.34

    prev_left = None
    prev_mid = None
    prev_right = None

    tip_bottom = bm.verts.new((0.0, -length * 0.5, 0.0))

    for i in range(1, rings):
        t = i / rings
        y = -length * 0.5 + t * length
        width = math.sin(t * math.pi) * max_width
        z_curve = math.sin(t * math.pi) * curl
        z_edge = z_curve + 0.04

        v_left = bm.verts.new((-width, y, z_edge))
        v_mid = bm.verts.new((0.0, y, z_curve))
        v_right = bm.verts.new((width, y, z_edge))

        if i == 1:
            bm.faces.new((tip_bottom, v_mid, v_left))
            bm.faces.new((tip_bottom, v_right, v_mid))
        else:
            bm.faces.new((prev_left, prev_mid, v_mid, v_left))
            bm.faces.new((prev_mid, prev_right, v_right, v_mid))

        prev_left, prev_mid, prev_right = v_left, v_mid, v_right

    tip_top = bm.verts.new((0.0, length * 0.5, curl * 0.4))
    bm.faces.new((prev_left, prev_mid, tip_top))
    bm.faces.new((prev_mid, prev_right, tip_top))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    # Add thickness with Solidify modifier
    solidify = obj.modifiers.new(name="Solidify", type="SOLIDIFY")
    solidify.thickness = 0.035
    obj.data.materials.append(mat)

    for poly in obj.data.polygons:
        poly.use_smooth = True

    # Small stem
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=10,
        radius=0.022,
        depth=0.2,
        location=(0, -length * 0.5 - 0.08, -0.01),
        rotation=(math.radians(90), 0, 0),
    )
    stem = bpy.context.active_object
    stem.name = "Stem"
    stem.data.materials.append(stem_mat)

    export_glb(filename)


if __name__ == "__main__":
    build_tea_basket()
    # Fresh matcha-green alpine tea leaf
    build_leaf("fresh_leaf.glb", color=(0.24, 0.58, 0.28), curl=0.09, roughness=0.38)
    # Dry brownish-amber withered leaf
    build_leaf("withered_leaf.glb", color=(0.48, 0.30, 0.16), curl=0.18, roughness=0.82)
