"""桌面构建时准备中英双语模型。安装后所有数据都由应用自身提供。"""
import hashlib
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent
CACHE = ROOT.parent / 'bin' / 'speech'
MODEL = 'vits-melo-tts-zh_en'
RELEASE = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models'
ORT = 'https://raw.githubusercontent.com/microsoft/onnxruntime/v1.31.1'


def digest(path):
    result = hashlib.sha256()
    with path.open('rb') as source:
        for block in iter(lambda: source.read(1024 * 1024), b''):
            result.update(block)
    return result.hexdigest()


def fetch(url, name, expected):
    path = CACHE / name
    if path.is_file() and digest(path) == expected:
        return path
    print(f'下载离线语音资源 {name}', flush=True)
    with TemporaryDirectory(dir=CACHE) as tmp:
        download = Path(tmp) / name
        subprocess.run(['curl', '-fsSL', '--retry', '2', '--connect-timeout', '20',
                        '--max-time', '900', '-o', download, url], check=True)
        if digest(download) != expected:
            raise ValueError(f'{name} 校验失败')
        download.replace(path)
    return path


def prepare(output):
    CACHE.mkdir(parents=True, exist_ok=True)
    output.mkdir(parents=True, exist_ok=True)
    files = {
        'model.onnx': 'bf30582eb1b012250a35b1a4a80e7dfbcf8485e7bb9de0d95efbbeef0e4ad86d',
        'tokens.txt': 'd18664a7e12bd7ea1022ddaf951e534e136815016c5a809d6b64156bffb4369d',
        'lexicon.txt': '7236884b02435ac5d10cf69b4be40a61b45aa676b5300f0e412f185748fee528',
        'LICENSE': '88a50e5a02bbc2a5c2f084dc19da751aa97b1690f5fda76cd8005c8634d1ca70',
    }
    if not all((CACHE / name).is_file() and digest(CACHE / name) == sha for name, sha in files.items()):
        archive = fetch(f'{RELEASE}/{MODEL}.tar.bz2', MODEL + '.tar.bz2',
                        '826530766943389dad1512371db97997f51676922039268178105d79b5db8217')
        with tarfile.open(archive, 'r|bz2') as bundle:
            for entry in bundle:
                name = Path(entry.name).name
                if name not in files or entry.name != f'{MODEL}/{name}' or not entry.isfile():
                    continue
                with TemporaryDirectory(dir=CACHE) as tmp:
                    extracted = Path(tmp) / name
                    with bundle.extractfile(entry) as source, extracted.open('wb') as target:
                        shutil.copyfileobj(source, target)
                    if digest(extracted) != files[name]:
                        raise ValueError(f'{name} 校验失败')
                    extracted.replace(CACHE / name)
    for name in files:
        shutil.copyfile(CACHE / name, output / name)
    for name, url, sha in [
        ('onnxruntime-LICENSE.txt', f'{ORT}/LICENSE', '2f07c72751aed99790b8a4869cf2311df85a860b22ded05fa22803587a48922c'),
        ('ThirdPartyNotices.txt', f'{ORT}/ThirdPartyNotices.txt', '143764b952fdb1a7c69ce653bfba74a7744d6a8a573bfb73e235fba356c83de3'),
    ]:
        shutil.copyfile(fetch(url, name, sha), output / name)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding="utf-8")
    prepare(Path(sys.argv[1]) / "speech")
