import { sourceUrl } from '../../../utils/photoGallery';
import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Skia } from '@shopify/react-native-skia';
import { loadImage } from '../skia/imageCache';
import { imageToFile } from '../exportCard';
import type { TweetMedia } from '../../../types/tweet';
import { Colors } from '../../../constants/theme';

type Props = { photo: TweetMedia; onClose: () => void; onCrop: (photo: TweetMedia) => void };

export function PhotoViewer({ photo, onClose, onCrop }: Props) {
  const { width, height } = useWindowDimensions();
  const [ratio, setRatio] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState({x: 0.5, y: 0.5});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [size, setSize] = useState({ w: photo.width || 1, h: photo.height || 1 });
  const start = useRef({x:0,y:0,cx:0.5,cy:0.5});
  const uri = sourceUrl(photo);
  const w = Math.min(width - 32, (height * 0.54) * (ratio || size.w / size.h));
  const h = w / (ratio || size.w / size.h);
  const scale = Math.max(w / size.w, h / size.h) * (ratio ? zoom : 1);
  const dw = size.w * scale, dh = size.h * scale;
  const clamp = (n: number) => Math.max(0, Math.min(1, n));
  async function apply() {
    setBusy(true);
    try {
      const image = await loadImage(uri);
      if (!image) throw new Error('Could not open this image.');
      const sw = image.width() * w / dw, sh = image.height() * h / dh;
      const factor = Math.min(1, 1800 / Math.max(sw, sh));
      const outW = Math.max(1, Math.round(sw * factor)), outH = Math.max(1, Math.round(sh * factor));
      const surface = Skia.Surface.MakeOffscreen(outW, outH) ?? Skia.Surface.Make(outW, outH);
      if (!surface) throw new Error('Could not crop this image.');
      surface.getCanvas().drawImageRect(image, Skia.XYWHRect((image.width()-sw)*center.x,(image.height()-sh)*center.y,sw,sh),
        Skia.XYWHRect(0,0,outW,outH), Skia.Paint());
      onCrop({...photo, url: await imageToFile(surface.makeImageSnapshot()), sourceUrl: uri, width: outW, height: outH, fit: 'contain'});
    } catch(e) { setError(e instanceof Error ? e.message : 'Could not crop image.'); }
    finally { setBusy(false); }
  }
  const button = (label: string, action: () => void, selected = false) => <Pressable key={label} accessibilityRole="button"
    disabled={busy} onPress={action} style={{backgroundColor:selected ? Colors.PRIMARY : Colors.SURFACE_RAISED, borderRadius:10, padding:12}}>
    <Text style={{color:selected ? Colors.BG_BASE : Colors.TEXT_HIGH}}>{label}</Text></Pressable>;
  return <SafeAreaView style={{flex:1, backgroundColor:Colors.BG_BASE}}><ScrollView scrollEnabled contentContainerStyle={{padding:16,gap:14,alignItems:'center'}}>
    {button('Back to photos',onClose)}
    <View style={{width:w,height:h,overflow:'hidden'}} onStartShouldSetResponder={() => !!ratio} onResponderTerminationRequest={() => false}
      onResponderGrant={e=>{start.current={x:e.nativeEvent.pageX,y:e.nativeEvent.pageY,cx:center.x,cy:center.y};}}
      onResponderMove={e=>setCenter({x:clamp(start.current.cx-(e.nativeEvent.pageX-start.current.x)/Math.max(1,dw-w)),
        y:clamp(start.current.cy-(e.nativeEvent.pageY-start.current.y)/Math.max(1,dh-h))})}>
      <Image source={{uri}} resizeMode="stretch" onLoad={e=>{const {width:w,height:h}=e.nativeEvent.source;if(w && h)setSize({w,h});}}
        style={{position:'absolute',width:dw,height:dh,left:(w-dw)*center.x,top:(h-dh)*center.y}} />
    </View>
    <View style={{flexDirection:'row',gap:6,flexWrap:'wrap'}}>{[['Full',0],['Square',1],['Portrait',0.8],['Wide',16/9]].map(([name,r]) =>
      button(String(name),()=>setRatio(Number(r)),ratio===r))}</View>
    {ratio > 0 && <><Text style={{color:Colors.TEXT_MED}}>Drag the image to position the crop.</Text>
      <View style={{flexDirection:'row',gap:8}}>{button('−',()=>setZoom(Math.max(1,zoom-0.25)))}{button('+',()=>setZoom(Math.min(4,zoom+0.25)))}{button('Apply crop',apply,true)}</View></>}
    {!!error && <Text style={{color:Colors.ERROR}}>{error}</Text>}
  </ScrollView></SafeAreaView>;
}
