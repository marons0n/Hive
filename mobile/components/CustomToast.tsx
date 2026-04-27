import React from 'react';
import { View, Image } from 'react-native';
import Toast, { BaseToast, ErrorToast, InfoToast } from 'react-native-toast-message';
import { useUser } from '../contexts/UserContext';
import { Colors } from '@/constants/theme';

export function CustomToast() {
  const { user } = useUser();

  const avatarSource = user?.profilePictureUrl || user?.profilePicture 
    ? { uri: user.profilePictureUrl || user.profilePicture } 
    : require('@/assets/images/user.png');

  const renderLeadingIcon = () => (
    <View style={{ justifyContent: 'center', alignItems: 'center', paddingLeft: 16 }}>
      <Image 
        source={avatarSource} 
        style={{ width: 40, height: 40, borderRadius: 20 }} 
      />
    </View>
  );

  const baseStyle = {
    borderLeftWidth: 0,
    backgroundColor: '#fff',
    borderRadius: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    width: '90%',
    paddingVertical: 12,
  };

  const text1Style = {
    fontSize: 18,
    fontWeight: '700' as const,
    color: '#000',
    marginBottom: 4,
  };

  const text2Style = {
    fontSize: 16,
    color: '#444',
  };

  const toastConfig = {
    success: (props: any) => (
      <BaseToast
        {...props}
        style={baseStyle}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        text1Style={text1Style}
        text2Style={text2Style}
        renderLeadingIcon={renderLeadingIcon}
      />
    ),
    error: (props: any) => (
      <ErrorToast
        {...props}
        style={baseStyle}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        text1Style={text1Style}
        text2Style={text2Style}
        renderLeadingIcon={renderLeadingIcon}
      />
    ),
    info: (props: any) => (
      <InfoToast
        {...props}
        style={baseStyle}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        text1Style={text1Style}
        text2Style={text2Style}
        renderLeadingIcon={renderLeadingIcon}
      />
    ),
  };

  return <Toast config={toastConfig} />;
}
