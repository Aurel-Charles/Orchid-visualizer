// Behind the screen: a colour (set on the page itself, see pageColor), or a video (webcam or yours),
// or your photo of Orchid lined up with the screen; plus a shade on top (Dim for the video, Vignette).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSettings } from '../../store/settings.js';
import { bgStore } from '../../store/live.js';
import { S } from '../../engine/state.js';
import { log } from '../../engine/log.js';
import { loadPhoto } from './photoDb.js';

// N20 = the purple of Telepathic's Orchid V Nitrous page, TI blue = the electric blue of the Orchid V plugin page
export const BG_COLORS = { black: '#000000', n20: '#36005C', ti: '#090A98' };

export function pageColor(s) {
  if (s.bg === 'video' || s.bg === 'photo') return '#000';
  return s.bg === 'custom' ? s.bgColor : BG_COLORS[s.bg] || BG_COLORS.black;
}

// Show a photo (from the menu, or the one kept in the browser)
export function showPhoto(blob, name) {
  if (bgStore.value.photoUrl) URL.revokeObjectURL(bgStore.value.photoUrl); // free the previous photo
  Object.assign(bgStore.value, { photoUrl: URL.createObjectURL(blob), photoName: name, photoError: false });
  bgStore.bump();
}

export default function Background() {
  const s = useSettings();
  const bg = bgStore.use();
  const video = useRef(null),
    photo = useRef(null),
    stream = useRef(null);
  const [photoBox, setPhotoBox] = useState(null);

  // the photo kept from last time
  useEffect(() => {
    loadPhoto()
      .then(rec => rec && showPhoto(rec.blob, rec.name))
      .catch(() => {});
  }, []);

  // the video: webcam (asked for when needed, stopped when not) or your file
  const isVideo = s.bg === 'video';
  useEffect(() => {
    const v = video.current;
    const stopCam = () => {
      if (stream.current) {
        stream.current.getTracks().forEach(t => t.stop());
        stream.current = null;
      }
    };
    if (!isVideo) {
      v.pause();
      stopCam();
      v.srcObject = null;
      return;
    }
    let cancelled = false;
    (async () => {
      if (s.bgSrc === 'webcam') {
        if (!stream.current) {
          try {
            stream.current = await navigator.mediaDevices.getUserMedia({
              video: { width: 1280, height: 720 },
              audio: false,
            });
          } catch (err) {
            log('! background webcam refused or not found: ' + err.message);
            bgStore.value.fileName = 'Webcam not available';
            bgStore.bump();
            return;
          }
        }
        if (cancelled) return;
        if (v.srcObject !== stream.current) {
          v.removeAttribute('src');
          v.srcObject = stream.current;
        }
      } else {
        stopCam();
        if (!bg.fileUrl) {
          v.removeAttribute('src');
          v.srcObject = null;
          return;
        }
        if (v.src !== bg.fileUrl) {
          v.srcObject = null;
          v.src = bg.fileUrl;
        }
      }
      v.play().catch(() => {});
    })();
    return () => {
      cancelled = true;
    };
  }, [isVideo, s.bgSrc, bg.fileUrl]);

  // the photo: sized and placed in screen widths, so it stays lined up at any window size
  useLayoutEffect(() => {
    const img = photo.current;
    if (s.bg !== 'photo' || !img.naturalWidth || !S.screen) return;
    const r = S.screen.getBoundingClientRect();
    const w = (r.width * s.photoZoom) / 100,
      h = (w * img.naturalHeight) / img.naturalWidth;
    setPhotoBox({
      width: w,
      height: h,
      left: r.left + r.width / 2 - w / 2 + (s.photoX / 100) * r.width,
      top: r.top + r.height / 2 - h / 2 + (s.photoY / 100) * r.width,
    });
  }, [s.bg, s.photoZoom, s.photoX, s.photoY, bg.layout, bg.photoUrl]);

  const shade = [];
  if (s.bgVig === 'on')
    shade.push(
      `radial-gradient(circle at 50% 45%, rgba(0,0,0,0) ${Math.round(45 - s.bgVigAmt * 0.35)}%, rgba(0,0,0,${((s.bgVigAmt / 100) * 0.95).toFixed(2)}) 100%)`,
    );
  if (isVideo) {
    const a = (s.bgDim / 100).toFixed(2);
    shade.push(`linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a}))`);
  }

  return (
    <>
      <video
        id="bgVideo"
        ref={video}
        muted
        loop
        playsInline
        style={{
          filter: s.bgBlur ? `blur(${s.bgBlur}px)` : '',
          transform: `${s.bgBlur ? 'scale(1.06) ' : ''}${s.bgSrc === 'webcam' && s.mirror ? 'scaleX(-1)' : ''}`,
        }}
      />
      <img
        id="bgPhoto"
        ref={photo}
        alt=""
        src={bg.photoUrl || undefined}
        style={photoBox || undefined}
        onLoad={e => {
          bgStore.value.layout++;
          bgStore.bump();
          log('Photo shown: ' + e.target.naturalWidth + '×' + e.target.naturalHeight);
        }}
        onError={() => {
          if (!bg.photoUrl) return;
          bgStore.value.photoError = true;
          bgStore.bump();
          log('! photo could not be opened (HEIC?)');
        }}
      />
      <div id="bgShade" style={{ background: shade.join(', ') || 'none' }} />
    </>
  );
}
