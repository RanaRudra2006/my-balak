import React, { useEffect, useRef } from 'react';
import { Animated, Image, View } from 'react-native';
import { APP_NAME } from '../config';
import { Button, C, s } from '../ui';

// Change the line under the app name here
const TAGLINE = 'Every balak, one family 🙏';

export default function Startup({ onStart }: { onStart: () => void }) {
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 900, useNativeDriver: false }).start();
  }, [fade]);

  return (
    <Animated.View style={[s.page, { flex: 1, justifyContent: 'space-between', alignItems: 'center', opacity: fade }]}>
      <View />
      <View style={{ alignItems: 'center', gap: 14 }}>
        <Image source={require('../../assets/icon.png')} style={{ width: 140, height: 140, borderRadius: 32 }} />
        <Animated.Text style={[s.title, { fontSize: 30, textAlign: 'center', marginBottom: 0 }]}>{APP_NAME}</Animated.Text>
        <Animated.Text style={{ fontSize: 16, color: C.soft, textAlign: 'center' }}>{TAGLINE}</Animated.Text>
      </View>
      <View style={{ alignSelf: 'stretch' }}>
        <Button title="Get Started" onPress={onStart} />
      </View>
    </Animated.View>
  );
}
