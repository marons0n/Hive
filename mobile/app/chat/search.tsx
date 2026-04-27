import { useState } from 'react';
import { View, TextInput, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import api from '@/lib/api';

type UserSearchItem = {
    id: number;
    name: string;
    profilePicture: string | null;
};

export default function UserSearchScreen() {
    const router = useRouter();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<UserSearchItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [startingChat, setStartingChat] = useState(false);

    const backgroundColor = Colors.light.background;
    const accent = Colors.light.amber;

    const handleSearch = async (text: string) => {
        setQuery(text);
        if (text.trim().length === 0) {
            setResults([]);
            return;
        }

        setLoading(true);
        try {
            const res = await api.get(`/users/search?q=${encodeURIComponent(text.trim())}`);
            if (res.ok) {
                const data = await res.json();
                setResults(data.content || []);
            }
        } catch (error) {
            console.error('Error searching users:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleUserSelect = async (user: UserSearchItem) => {
        if (startingChat) return;
        setStartingChat(true);

        try {
            const res = await api.post('/conversations', { otherUserId: user.id });
            if (res.ok) {
                const data = await res.json();
                router.replace({
                    pathname: '/chat/[id]',
                    params: { id: String(data.id), name: user.name },
                });
            } else {
                console.error('Failed to start conversation');
            }
        } catch (error) {
            console.error('Error starting conversation:', error);
        } finally {
            setStartingChat(false);
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top', 'bottom']}>
            <Stack.Screen options={{ headerShown: false }} />
            
            <View style={styles.headerRow}>
                <TouchableOpacity
                    onPress={() => router.back()}
                    style={styles.backButton}
                    hitSlop={10}
                    activeOpacity={0.85}
                >
                    <IconSymbol name="chevron.left" size={28} color="#000" />
                </TouchableOpacity>

                <TextInput
                    style={styles.searchInput}
                    placeholder="Search users..."
                    placeholderTextColor="#999"
                    value={query}
                    onChangeText={handleSearch}
                    autoFocus
                    autoCapitalize="none"
                    autoCorrect={false}
                />
            </View>

            {loading ? (
                <ActivityIndicator size="large" color={accent} style={{ marginTop: 40 }} />
            ) : (
                <FlatList
                    data={results}
                    keyExtractor={(item) => String(item.id)}
                    contentContainerStyle={styles.listContent}
                    keyboardShouldPersistTaps="handled"
                    ListEmptyComponent={
                        query.trim().length > 0 ? (
                            <View style={styles.emptyState}>
                                <ThemedText style={{ opacity: 0.6 }}>No users found.</ThemedText>
                            </View>
                        ) : null
                    }
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={styles.userRow}
                            onPress={() => handleUserSelect(item)}
                            activeOpacity={0.8}
                        >
                            <View style={styles.avatarContainer}>
                                <Image
                                    source={item.profilePicture ? { uri: item.profilePicture } : require('@/assets/images/user.png')}
                                    style={styles.avatarImage}
                                />
                            </View>
                            <ThemedText style={styles.userName}>{item.name}</ThemedText>
                        </TouchableOpacity>
                    )}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: 10,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0,0,0,0.05)',
    },
    backButton: {
        padding: 8,
        marginLeft: -16,
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        height: 40,
        backgroundColor: '#F5F5F5',
        borderRadius: 20,
        paddingHorizontal: 16,
        fontSize: 16,
        color: '#000',
    },
    listContent: {
        paddingVertical: 12,
    },
    userRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0,0,0,0.05)',
    },
    avatarContainer: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#eee',
        overflow: 'hidden',
        marginRight: 16,
    },
    avatarImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    userName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000',
    },
    emptyState: {
        marginTop: 40,
        alignItems: 'center',
    },
});
