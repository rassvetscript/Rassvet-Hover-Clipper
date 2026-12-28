import os
import re
import sys
import shutil

def remove_comments_py(content):
    # Python: # 라인 주석과 ''' ''' 또는 """ """ 블록 주석 제거 (문자열 내부 주석은 처리되지 않음)
    content = re.sub(r'(?s)"""(.*?)"""', '', content)
    content = re.sub(r"(?s)'''(.*?)'''", '', content)
    content = re.sub(r'#.*', '', content)
    return content.strip()

def remove_comments_css(content):
    # CSS: /* */ 주석 제거
    return re.sub(r'/\*.*?\*/', '', content, flags=re.DOTALL).strip()

def remove_comments_html(content):
    # HTML: <!-- --> 주석 제거
    return re.sub(r'<!--.*?-->', '', content, flags=re.DOTALL).strip()

def remove_comments_js(content):
    # 문자열과 주석을 구분하여 매치
    pattern = re.compile(
        r'("(?:\\.|[^\\"])*"|'   # 더블 쿼테이션 문자열
        r"'(?:\\.|[^\\'])*'|"   # 싱글 쿼테이션 문자열
        r'/\*.*?\*/|'           # 블록 주석
        r'//.*?$)',             # 라인 주석
        re.DOTALL | re.MULTILINE
    )

    def replacer(match):
        s = match.group(0)
        if s.startswith('"') or s.startswith("'"):
            return s
        else:
            return ''

    return re.sub(pattern, replacer, content).strip()

def remove_comments(file_path):
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
    except UnicodeDecodeError:
        print(f"Encoding error in {file_path}, skipping.")
        return False

    ext = os.path.splitext(file_path)[1].lower()
    if ext == '.py':
        new_content = remove_comments_py(content)
    elif ext == '.css':
        new_content = remove_comments_css(content)
    elif ext == '.html':
        new_content = remove_comments_html(content)
    elif ext == '.js':
        new_content = remove_comments_js(content)
    else:
        return False

    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(new_content)
    print(f"Processed: {file_path}")
    return True

def batch_process_comments(dir_path, script_name):
    target_exts = ['.py', '.css', '.html', '.js']
    files_to_delete = ['build_i18n.py', 'source.yaml', script_name]  # 스크립트 이름 동적 추가

    for root, dirs, files in os.walk(dir_path):
        # 먼저 특정 파일 삭제
        for file in files:
            if file in files_to_delete:
                full_path = os.path.join(root, file)
                try:
                    os.remove(full_path)
                    print(f"Deleted: {full_path}")
                except Exception as e:
                    print(f"Failed to delete {full_path}: {e}")

        # 그 후 주석 제거 대상 파일 처리 (삭제 후 files 리스트가 변경되지 않도록 별도 순회)
        for file in files:
            if file not in files_to_delete and os.path.splitext(file)[1].lower() in target_exts:
                full_path = os.path.join(root, file)
                if os.path.exists(full_path):  # 삭제되지 않은 파일만 처리
                    remove_comments(full_path)

def duplicate_dir_with_suffix(source_dir):
    parent_dir = os.path.dirname(os.path.abspath(source_dir))
    base_name = os.path.basename(source_dir)
    new_dir_name = f"{base_name}_release"
    new_dir_path = os.path.join(parent_dir, new_dir_name)

    # 이미 존재하면 삭제 후 복사 (덮어씌움)
    if os.path.exists(new_dir_path):
        print(f"Directory {new_dir_path} exists. Removing it to replace.")
        shutil.rmtree(new_dir_path)

    shutil.copytree(source_dir, new_dir_path)
    print(f"Duplicated directory to {new_dir_path}")
    return new_dir_path

if __name__ == '__main__':
    orig_dir = sys.argv[1] if len(sys.argv) > 1 else os.getcwd()
    if not os.path.isdir(orig_dir):
        print(f"Error: {orig_dir} is not a valid directory.")
        sys.exit(1)

    script_name = os.path.basename(sys.argv[0])  # 현재 스크립트 이름 동적 가져오기
    release_dir = duplicate_dir_with_suffix(orig_dir)
    batch_process_comments(release_dir, script_name)
