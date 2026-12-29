"""Offline Vietnamese cues. Python 3.12 + piper-tts 1.9.3, vi_VN-vais1000-medium.
Usage: python tools/build_prompts.py /path/to/vi_VN-vais1000-medium.onnx
Keep the matching .onnx.json next to the model. No model or engine shipped in the app.
"""
from pathlib import Path
import sys
import audioop
import numpy as np
from piper_tts import PiperVoice
from piper_tts.config import SynthesisConfig

ROOT = Path(__file__).resolve().parents[1]/'app/src/main/assets/vi'
CUES = {
    'left':'Rẽ trái.', 'right':'Rẽ phải.', 'straight':'Đi thẳng.', 'uturn':'Quay đầu.',
    'slight_left':'Chếch trái.', 'slight_right':'Chếch phải.',
    'sharp_left':'Rẽ gấp bên trái.', 'sharp_right':'Rẽ gấp bên phải.',
    'keep_left':'Giữ bên trái.', 'keep_right':'Giữ bên phải.',
    'round':'Vào vòng xuyến.', 'exit_round':'Ra khỏi vòng xuyến.',
    'merge':'Nhập làn.', 'exit':'Đi theo lối ra.', 'fork':'Chú ý chỗ phân nhánh.',
    'arrival':'Bạn đã đến gần điểm đích.', 'end':'Đã tới cuối tuyến. Hãy kiểm tra vị trí đích.',
    'via':'Sắp tới điểm dừng.', 'reroute':'Đang tìm đường mới.',
    'over':'Bạn đang vượt tốc độ. Hãy giảm tốc độ.', 'camera':'Chú ý, camera giao thông.',
    'speedcam':'Chú ý, camera tốc độ.', 'signal':'Chú ý, đèn tín hiệu giao thông.',
    'school':'Chú ý, khu vực trường học.', 'stop':'Chú ý, biển dừng lại.',
    'yield':'Chú ý, biển nhường đường.', 'rail':'Chú ý, giao cắt đường sắt.',
    'bump':'Chú ý, gờ giảm tốc.', 'crossing':'Chú ý, lối sang đường.',
    'toll':'Chú ý, trạm thu phí.', 'limit':'Chú ý biển giới hạn tốc độ.',
    'warning':'Chú ý quan sát biển báo.', 'ahead':'Phía trước', 'then':'Sau đó',
    'next':'Đi tiếp.', 'test':'Giọng hướng dẫn tiếng Việt đã sẵn sàng.',
}
DIGITS = 'không một hai ba bốn năm sáu bảy tám chín'.split()


def words(n):
    h, r = divmod(n, 100)
    t, u = divmod(r, 10)
    parts = [DIGITS[h]+' trăm'] if h else []
    if t:
        parts.append('mười' if t == 1 else DIGITS[t]+' mươi')
    elif h and u:
        parts.append('linh')
    if u:
        parts.append('lăm' if t and u == 5 else DIGITS[u])
    return ' '.join(parts)


def build(model_path):
    voice = PiperVoice.load(model_path)
    config = SynthesisConfig(length_scale=1.12, noise_scale=.42, noise_w_scale=.25, volume=.86)
    ROOT.mkdir(exist_ok=True)
    cues = dict(CUES)
    for n in range(5, 451, 5):
        cues['d'+str(n)] = 'Sau '+words(n)+' mét,'
    for n in range(5, 161, 5):
        cues['s'+str(n)] = 'Giới hạn '+words(n)+' ki lô mét một giờ.'
    for key,text in cues.items():
        raw = b''.join(c.audio_int16_bytes for c in voice.synthesize(text, config))
        raw,_ = audioop.ratecv(raw,2,1,voice.config.sample_rate,16000,None)
        pcm = np.frombuffer(raw, dtype='<i2')
        spoken = np.where(np.abs(pcm)>140)[0]
        assert len(spoken)>100 and 2500<len(pcm)<85000, (key,len(pcm))
        clip=pcm[max(0,spoken[0]-600):spoken[-1]+1050]
        (ROOT/(key+'.ulaw')).write_bytes(audioop.lin2ulaw(clip.tobytes(),2))
    print(len(cues), 'Vietnamese voice prompts')


if __name__=='__main__':
    build(sys.argv[1])
