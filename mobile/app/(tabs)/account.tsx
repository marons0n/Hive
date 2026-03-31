import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, SafeAreaView, Platform, Image, ActivityIndicator } from 'react-native';
import { IconSymbol } from '@/components/ui/icon-symbol';
import * as SecureStore from 'expo-secure-store';

import { useRouter } from 'expo-router';
import { useUser } from '../../contexts/UserContext';
import { Colors } from '@/constants/theme';

export default function AccountScreen() {
    const router = useRouter();
    const { user, loading } = useUser();

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.container}>
                {/* Header Section */}
                <TouchableOpacity
                    style={styles.header}
                    activeOpacity={0.7}
                    onPress={() => router.push('/account/profile')}
                >
                    <View style={styles.headerTextContainer}>
                        {loading ? (
                            <ActivityIndicator size="small" color="#F4B400" style={{ alignSelf: 'flex-start' }} />
                        ) : (
                            <>
                                <Text style={styles.name}>{user ? `${user.firstName} ${user.lastName}` : 'Guest User'}</Text>
                                <Text style={styles.school}>{user?.university || 'University'}</Text>
                            </>
                        )}
                    </View>
                    <View style={styles.avatarContainer}>
                        <Image
                            source={(user?.profilePictureUrl || user?.profilePicture) ? { uri: user.profilePictureUrl || user.profilePicture } : require('@/assets/images/user.png')}
                            style={styles.avatarImage}
                        />
                    </View>
                </TouchableOpacity>

                {/* Menu Items */}
                <View style={styles.menuContainer}>
                    <MenuItem icon="heart.fill" title="View Favorites" onPress={() => router.push('/account/favorites' as any)} />
                    <MenuItem icon="shippingbox.fill" title="Purchases" />
                    <MenuItem icon="gearshape.fill" title="Settings" />
                    <MenuItem icon="info.circle.fill" title="About Hive" hasBottomBorder={false} />
                    <MenuItem
                        icon="arrow.right.square.fill"
                        title="Logout"
                        hasBottomBorder={false}
                        onPress={async () => {
                            try {
                                const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8080";
                                await fetch(`${API_URL}/api/v1/auth/logout`, { method: "POST" });
                            } catch (e) { }
                            await SecureStore.deleteItemAsync("userSession");
                            router.replace("/splash");
                        }}
                    />
                </View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>© Hive App 2026</Text>
                </View>
            </View>
        </SafeAreaView>
    );
}

function MenuItem({
    icon,
    title,
    hasBottomBorder = true,
    onPress
}: {
    icon: React.ComponentProps<typeof IconSymbol>['name'];
    title: string;
    hasBottomBorder?: boolean;
    onPress?: () => void;
}) {
    return (
        <View>
            <TouchableOpacity style={styles.menuItem} activeOpacity={0.7} onPress={onPress}>
                <View style={styles.iconContainer}>
                    <IconSymbol name={icon} size={28} color="#000" />
                </View>
                <Text style={styles.menuText}>{title}</Text>
            </TouchableOpacity>
            {hasBottomBorder && <View style={styles.bottomBorder} />}
        </View>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.light.background,
    },
    container: {
        flex: 1,
        backgroundColor: Colors.light.background,
    },
    header: {
        //backgroundColor: '#EFEFEF',
        //backgroundColor: Colors.light.amber,

        flexDirection: 'row',
        paddingHorizontal: 24,
        paddingVertical: 36,
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: Platform.OS === 'android' ? 24 : 0, // Fallback for android status bar if not handled by safe area
    },
    headerTextContainer: {
        flex: 1,
    },
    name: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#000',
        marginBottom: 6,
        letterSpacing: -0.5,
    },
    school: {
        fontSize: 18,
        fontWeight: '600',
        color: '#000',
    },
    avatarContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
        overflow: 'hidden',
    },
    avatarImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    menuContainer: {
        marginTop: 16,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 20,
        paddingHorizontal: 32,
    },
    bottomBorder: {
        height: 1,
        backgroundColor: '#E0E0E0',
        marginHorizontal: 32,
    },
    iconContainer: {
        width: 40,
        alignItems: 'center',
    },
    menuText: {
        fontSize: 20,
        marginLeft: 16,
        color: '#000',
    },
    footer: {
        position: 'absolute',
        bottom: 110, // above the tab bar
        left: 0,
        right: 0,
        alignItems: 'center',
    },
    footerText: {
        fontSize: 14,
        color: '#A0A0A0',
    }
});
