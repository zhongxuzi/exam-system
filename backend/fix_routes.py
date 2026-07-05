import re, glob, os

api_dir = os.path.join(os.path.dirname(__file__), 'app', 'api')

for f in glob.glob(os.path.join(api_dir, '*.py')):
    basename = os.path.basename(f)
    if basename == '__init__.py':
        continue
    with open(f, 'r', encoding='utf-8') as fh:
        lines = fh.readlines()
    
    changed = False
    new_lines = []
    for line in lines:
        # Match: @router.xxx("/")
        # or:    @router.xxx("/", response_model=...)
        m = re.match(r'^(\s*@router\.(get|post|put|delete)\()"(/)"((?:,.*)?\))(.*)$', line)
        if m:
            prefix = m.group(1)
            method = m.group(2)
            rest = m.group(4) + m.group(5)
            # rest is like: ", response_model=List[QuestionResponse])"
            # or just: ")"
            new_line = f'{prefix}""){rest}\n'
            new_lines.append(new_line)
            changed = True
        else:
            new_lines.append(line)
    
    if changed:
        with open(f, 'w', encoding='utf-8', newline='\n') as fh:
            fh.writelines(new_lines)
        print(f'Fixed: {basename}')

print('Done')
