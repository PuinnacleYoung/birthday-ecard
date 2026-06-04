import struct

def read_string(data, offset, length):
    return data[offset:offset+length].decode('utf-8', errors='ignore')

def parse_record(data, offset, depth=0):
    results = []
    if offset >= len(data):
        return results, offset
    
    # FBX record header
    end_offset = struct.unpack_from('<I', data, offset)[0]
    if end_offset == 0:
        return results, offset + 13  # NULL record
    
    num_props = struct.unpack_from('<I', data, offset + 4)[0]
    prop_list_len = struct.unpack_from('<I', data, offset + 8)[0]
    name_len = data[offset + 12]
    name = read_string(data, offset + 13, name_len)
    
    prop_offset = offset + 13 + name_len
    
    # Extract string properties (likely object names)
    prop_pos = prop_offset
    for i in range(min(num_props, 5)):  # check first few props
        if prop_pos >= len(data) - 1:
            break
        type_code = data[prop_pos:prop_pos+1]
        if type_code == b'S':
            str_len = struct.unpack_from('<I', data, prop_pos + 1)[0]
            if str_len < 200 and str_len > 0:
                s = read_string(data, prop_pos + 5, str_len)
                if len(s) >= 2 and any(c.isalpha() for c in s):
                    results.append((name, s))
            prop_pos += 5 + str_len
        elif type_code == b'R':
            raw_len = struct.unpack_from('<I', data, prop_pos + 1)[0]
            prop_pos += 5 + raw_len
        elif type_code == b'I':
            prop_pos += 5
        elif type_code == b'L':
            prop_pos += 9
        elif type_code == b'F' or type_code == b'D':
            prop_pos += 5 if type_code == b'F' else 9
        elif type_code == b'i' or type_code == b'l' or type_code == b'f' or type_code == b'd':
            array_len = struct.unpack_from('<I', data, prop_pos + 1)[0]
            encoding = struct.unpack_from('<I', data, prop_pos + 5)[0]
            comp_len = struct.unpack_from('<I', data, prop_pos + 9)[0]
            prop_pos += 13 + comp_len
        elif type_code == b'b':
            array_len = struct.unpack_from('<I', data, prop_pos + 1)[0]
            encoding = struct.unpack_from('<I', data, prop_pos + 5)[0]
            comp_len = struct.unpack_from('<I', data, prop_pos + 9)[0]
            prop_pos += 13 + comp_len
        elif type_code == b's':
            str_len = struct.unpack_from('<I', data, prop_pos + 1)[0]
            prop_pos += 5 + str_len
        else:
            prop_pos += 1
    
    # Parse nested records
    nested_offset = prop_offset + prop_list_len
    while nested_offset < end_offset and nested_offset < len(data) - 12:
        if data[nested_offset:nested_offset+4] == b'\x00\x00\x00\x00':
            break
        nested, nested_offset = parse_record(data, nested_offset, depth + 1)
        results.extend(nested)
    
    return results, end_offset

with open(r'C:\Users\pandanyang\Desktop\All\xuan.fbx', 'rb') as f:
    data = f.read()

print(f"File size: {len(data)} bytes")
print(f"Header: {data[:20]}")

# Skip header (27 bytes for FBX binary)
offset = 27
all_results = []
while offset < len(data) - 12:
    if data[offset:offset+4] == b'\x00\x00\x00\x00':
        break
    results, offset = parse_record(data, offset)
    all_results.extend(results)

# Filter interesting names
print("\n=== Model/Material/Geometry names ===")
for rec_type, name in all_results:
    if rec_type in ('Model', 'Material', 'Geometry', 'Deformer', 'NodeAttribute'):
        print(f"  [{rec_type}] {name}")

print("\n=== All string properties (first 50) ===")
for rec_type, name in all_results[:50]:
    print(f"  [{rec_type}] {name}")
