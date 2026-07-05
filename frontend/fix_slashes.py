import re, glob, os

src_dir = os.path.join(os.path.dirname(__file__), 'src')

for f in glob.glob(os.path.join(src_dir, '**', '*.jsx'), recursive=True):
    with open(f, 'r', encoding='utf-8') as fh:
        content = fh.read()
    
    # Fix: api.get('/exams' → api.get('/exams/'
    # Fix: api.get('/questions' → api.get('/questions/'
    # etc. but NOT if already has / after the path
    new = re.sub(
        r"api\.(get|post|put|delete)\('/([a-z-]+)'",
        lambda m: f"api.{m.group(1)}('/{m.group(2)}/'",
        content
    )
    
    if new != content:
        with open(f, 'w', encoding='utf-8', newline='\n') as fh:
            fh.write(new)
        print(f'Fixed: {os.path.basename(f)}')

print('Done')
