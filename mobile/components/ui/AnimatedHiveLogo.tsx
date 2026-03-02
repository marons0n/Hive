import React, { useEffect, useState } from 'react';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import Animated, {
    useSharedValue,
    useAnimatedProps,
    withTiming,
    Easing,
    withRepeat,
    runOnJS,
} from 'react-native-reanimated';
import { View } from 'react-native';

const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

export function AnimatedHiveLogo({ refreshing }: { refreshing: boolean }) {
    const [key, setKey] = useState(0); // Optional force-render key
    const progress = useSharedValue(-2); // Start far left

    useEffect(() => {
        if (refreshing) {
            // Cycle 2 times over ~3 seconds (1.5 seconds each cycle)
            progress.value = -1;
            progress.value = withRepeat(
                withTiming(2, {
                    duration: 1500,
                    easing: Easing.inOut(Easing.ease),
                }),
                2,
                false
            );
        } else {
            progress.value = -2; // Send it off screen immediately when done
        }
    }, [refreshing]);

    const animatedProps = useAnimatedProps(() => {
        // We bind the x1, x2 attributes to relative percentages.
        const x1 = `${progress.value * 100}%`;
        const x2 = `${(progress.value + 1) * 100}%`;
        return {
            x1,
            x2,
        };
    });

    return (
        <View style={{ width: 120, height: 50 }}>
            {/* We layer a black logo underneath just in case the gradient animation goes wrong on older devices */}
            <Svg viewBox="0 0 272.3 111.55" width="120" height="50" style={{ position: 'absolute' }}>
                <Path
                    d="M57.69,9.94c2.01-13.79,2.2,7.34-17.58,37.6C25.45,69.96,3.82,100.99,5.75,98.47c2.47-3.23,38.51-36.07,50.75-40.4,31.46-11.13,17.61,23.17,16.42,26.91-1.19,3.74-1.29,8.43,1.73,10.93,4.31,3.58,10.71-.07,14.84-3.86,10.31-9.44,26.93-32.02,25.88-30.39-2.85,4.42-5.54,9.29-7.23,14.26-5.53,16.21,9.7,31.83,31.03,14.44,15.06-12.28,14.59-20.48,17.03-26.73,2.75-7.03.65,28.67-1.37,34.73-.82,2.46,44.2-45.7,38.71-33.76-10.95,23.78,49.49,20.2,52.68,15.97,9.2-12.2,2.85-18.46-10.94-15.38-10.08,2.26-28.84,12.8-37.38,24.49-9.6,13.15,6.79,9.69,22.15,9.92,13.11.2,30.15-1.96,38.31.62,8.79,2.77,9.89,9.04,6.62,3.43"
                    fill="none"
                    stroke="#231f20"
                    strokeMiterlimit="10"
                    strokeWidth="11.25"
                />
                <Path
                    d="M131.52,37c-.04,1.42-2.1,1.42-2.14,0,.04-1.42,2.1-1.42,2.14,0Z"
                    fill="#231f20"
                    stroke="#231f20"
                    strokeMiterlimit="10"
                    strokeWidth="11.25"
                />
            </Svg>

            {/* Animated gradient layer */}
            <Svg viewBox="0 0 272.3 111.55" width="120" height="50" style={{ position: 'absolute' }}>
                <Defs>
                    {/* @ts-ignore */}
                    <AnimatedLinearGradient
                        id="slideGrad"
                        animatedProps={animatedProps}
                        y1="0%"
                        y2="0%"
                    >
                        <Stop offset="0%" stopColor="#231f20" stopOpacity="0" />
                        <Stop offset="25%" stopColor="#231f20" stopOpacity="0" />

                        <Stop offset="35%" stopColor="#F4B400" />
                        <Stop offset="50%" stopColor="#FFFFFF" />
                        <Stop offset="65%" stopColor="#F4B400" />

                        <Stop offset="75%" stopColor="#231f20" stopOpacity="0" />
                        <Stop offset="100%" stopColor="#231f20" stopOpacity="0" />
                    </AnimatedLinearGradient>
                </Defs>
                <Path
                    d="M57.69,9.94c2.01-13.79,2.2,7.34-17.58,37.6C25.45,69.96,3.82,100.99,5.75,98.47c2.47-3.23,38.51-36.07,50.75-40.4,31.46-11.13,17.61,23.17,16.42,26.91-1.19,3.74-1.29,8.43,1.73,10.93,4.31,3.58,10.71-.07,14.84-3.86,10.31-9.44,26.93-32.02,25.88-30.39-2.85,4.42-5.54,9.29-7.23,14.26-5.53,16.21,9.7,31.83,31.03,14.44,15.06-12.28,14.59-20.48,17.03-26.73,2.75-7.03.65,28.67-1.37,34.73-.82,2.46,44.2-45.7,38.71-33.76-10.95,23.78,49.49,20.2,52.68,15.97,9.2-12.2,2.85-18.46-10.94-15.38-10.08,2.26-28.84,12.8-37.38,24.49-9.6,13.15,6.79,9.69,22.15,9.92,13.11.2,30.15-1.96,38.31.62,8.79,2.77,9.89,9.04,6.62,3.43"
                    fill="none"
                    stroke="url(#slideGrad)"
                    strokeMiterlimit="10"
                    strokeWidth="11.25"
                />
                <Path
                    d="M131.52,37c-.04,1.42-2.1,1.42-2.14,0,.04-1.42,2.1-1.42,2.14,0Z"
                    fill="url(#slideGrad)"
                    stroke="url(#slideGrad)"
                    strokeMiterlimit="10"
                    strokeWidth="11.25"
                />
            </Svg>
        </View>
    );
}
