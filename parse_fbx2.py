import struct

def read_string(data, offset, length):
    return data[offset:offset+length].decode('utf-8', errors='ignore')

def parse_all(data, offset=0, depth=0, path=""):
    results = []
    if offset >= len(data) - 12:
        return results, offset
    
    end_offset = struct.unpack_from('<I', data, offset)[0]
    if end_offset == 0:
        return results, offset + 13
    
    num_props = struct.unpack_from('<I', data, offset + 4)[0]
    prop_list_len = struct.unpack_from('<I', data, offset + 8)[0]
    name_len = data[offset + 12]
    name = read_string(data, offset + 13, name_len)
    
    full_path = f"{path}/{name}" if path else name
    
    prop_offset = offset + 13 + name_len
    props = []
    
    prop_pos = prop_offset
    for i in range(num_props):
        if prop_pos >= len(data) - 1:
            break
        type_code = data[prop_pos:prop_pos+1]
        if type_code == b'S':
            str_len = struct.unpack_from('<I', data, prop_pos + 1)[0]
            s = read_string(data, prop_pos + 5, str_len)
            props.append(('S', s))
            prop_pos += 5 + str_len
        elif type_code == b'R':
            raw_len = struct.unpack_from('<I', data, prop_pos + 1)[0]
            prop_pos += 5 + raw_len
        elif type_code == b'I':
            val = struct.unpack_from('<i', data, prop_pos + 1)[0]
            props.append(('I', val))
            prop_pos += 5
        elif type_code == b'L':
            val = struct.unpack_from('<q', data, prop_pos + 1)[0]
            props.append(('L', val))
            prop_pos += 9
        elif type_code == b'F':
            val = struct.unpack_from('<f', data, prop_pos + 1)[0]
            props.append(('F', val))
            prop_pos += 5
        elif type_code == b'D':
            val = struct.unpack_from('<d', data, prop_pos + 1)[0]
            props.append(('D', val))
            prop_pos += 9
        elif type_code in (b'i', b'l', b'f', b'd', b'b'):
            array_len = struct.unpack_from('<I', data, prop_pos + 1)[0]
            encoding = struct.unpack_from('<I', data, prop_pos + 5)[0]
            comp_len = struct.unpack_from('<I', data, prop_pos + 9)[0]
            prop_pos += 13 + comp_len
        elif type_code == b's':
            str_len = struct.unpack_from('<I', data, prop_pos + 1)[0]
            s = read_string(data, prop_pos + 5, str_len)
            props.append(('s', s))
            prop_pos += 5 + str_len
        else:
            prop_pos += 1
    
    results.append((full_path, props))
    
    nested_offset = prop_offset + prop_list_len
    while nested_offset < end_offset and nested_offset < len(data) - 12:
        if data[nested_offset:nested_offset+4] == b'\x00\x00\x00\x00':
            break
        nested, nested_offset = parse_all(data, nested_offset, depth + 1, full_path)
        results.extend(nested)
    
    return results, end_offset

with open(r'C:\Users\pandanyang\Desktop\All\xuan.fbx', 'rb') as f:
    data = f.read()

offset = 27
all_data = []
while offset < len(data) - 12:
    if data[offset:offset+4] == b'\x00\x00\x00\x00':
        break
    chunk, offset = parse_all(data, offset)
    all_data.extend(chunk)

# Find Geometry records with material indices
print("=== Geometry details ===")
for path, props in all_data:
    if 'Geometry' in path and 'Mesh' not in path.split('/')[-1]:
        print(f"\nPath: {path}")
        for ptype, pval in props[:10]:
            print(f"  {ptype}: {pval}")

# Find material references in Layers
print("\n=== Material references ===")
for path, props in all_data:
    if 'Material' in path or 'LayerElementMaterial' in path:
        print(f"\nPath: {path}")
        for ptype, pval in props[:10]:
            print(f"  {ptype}: {pval}")

# Find all records with integer arrays (could be material indices)
print("\n=== LayerElementMaterial arrays ===")
for path, props in all_data:
    if 'LayerElementMaterial' in path:
        print(f"\nPath: {path}")
        for ptype, pval in props:
            if ptype in ('I', 'i', 's', 'S'):
                print(f"  {ptype}: {pval}")
