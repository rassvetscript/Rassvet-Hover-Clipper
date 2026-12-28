import os
import json
import yaml

def generate_locales_from_yaml(yaml_path, output_dir="_locales"):
    """
    YAML 파일을 기반으로 Chrome 확장 프로그램의 _locales 폴더와 messages.json을 생성합니다.
    
    :param yaml_path: 입력 YAML 파일 경로 (예: "source.yaml")
    :param output_dir: 출력 _locales 폴더 경로 (기본: "_locales")
    """
    try:
        # YAML 파일 로드
        with open(yaml_path, "r", encoding="utf-8") as f:
            data = yaml.safe_load(f)
        
        if not data:
            raise ValueError("YAML 파일이 비어 있거나 유효하지 않습니다.")
        
        # 모든 고유 언어 추출
        languages = set()
        for values in data.values():
            if isinstance(values, dict):
                languages.update(values.keys())
        
        if not languages:
            raise ValueError("YAML 파일에서 언어 번역을 찾을 수 없습니다.")
        
        # 각 언어별 폴더와 messages.json 생성
        for lang in languages:
            lang_dir = os.path.join(output_dir, lang)
            os.makedirs(lang_dir, exist_ok=True)
            
            messages = {}
            for key, translations in data.items():
                if isinstance(translations, dict) and lang in translations:
                    messages[key] = {
                        "message": translations[lang],
                        "description": ""  # 필요 시 description을 추가/수정하세요
                    }
            
            json_path = os.path.join(lang_dir, "messages.json")
            with open(json_path, "w", encoding="utf-8") as f:
                json.dump(messages, f, ensure_ascii=False, indent=2)
        
        print(f"_locales 폴더 생성 완료: {output_dir}")
        print(f"생성된 언어: {', '.join(sorted(languages))}")
    
    except FileNotFoundError:
        print(f"오류: YAML 파일 '{yaml_path}'을 찾을 수 없습니다.")
    except yaml.YAMLError as e:
        print(f"오류: YAML 파싱 중 문제 발생 - {e}")
    except Exception as e:
        print(f"예상치 못한 오류: {e}")

# 사용 예시: source.yaml 파일을 기반으로 _locales 생성
if __name__ == "__main__":
    generate_locales_from_yaml("source.yaml")
