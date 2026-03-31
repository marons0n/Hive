import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';

export default function FavoritesScreen() {
    const router = useRouter();

    const [favorites] = useState([
        {
            id: '1',
            title: 'Vintage Leather Jacket',
            price: '$120.00',
            imageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?fit=crop&w=500&q=80',
        },
        {
            id: '2',
            title: 'MacBook Pro M1 2020',
            price: '$850.00',
            imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?fit=crop&w=500&q=80',
        },
        {
            id: '3',
            title: 'Mechanical Keyboard',
            price: '$45.00',
            imageUrl: 'https://images.unsplash.com/photo-1595225476474-97560ac0526e?fit=crop&w=500&q=80',
        }
    ]);

    return (
        <SafeAreaView style={styles.safeArea}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <IconSymbol name="chevron.left" size={28} color="#000" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Favorites</Text>
                <View style={{ width: 28 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {favorites.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <IconSymbol name="heart.slash.fill" size={48} color="#CCC" />
                        <Text style={styles.emptyText}>You haven't favorited any items yet.</Text>
                    </View>
                ) : (
                    <View style={styles.listContainer}>
                        {favorites.map((item) => (
                            <TouchableOpacity
                                key={item.id}
                                style={styles.itemContainer}
                                onPress={() => router.push(`/listing/${item.id}`)}
                                activeOpacity={0.9}
                            >
                                {item.imageUrl ? (
                                    <Image style={styles.imagePlaceholder} source={{ uri: item.imageUrl }} />
                                ) : (
                                    <View style={styles.imagePlaceholder} />
                                )}
                                <View style={styles.details}>
                                    <ThemedText style={styles.title} numberOfLines={1}>
                                        {item.title}
                                    </ThemedText>
                                    <ThemedText style={styles.price}>{item.price}</ThemedText>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.light.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingVertical: 12,
    },
    backButton: {
        padding: 8,
        marginLeft: -16,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#000',
    },
    scrollContent: {
        padding: 24,
        paddingBottom: 40,
    },
    listContainer: {
        gap: 20,
    },
    itemContainer: {
        marginBottom: 0,
    },
    imagePlaceholder: {
        width: '100%',
        height: 200,
        backgroundColor: '#D9D9D9',
        borderRadius: 12,
        marginBottom: 12,
    },
    details: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    title: {
        fontSize: 16,
        fontWeight: '400',
        color: '#000',
        flex: 1,
        marginRight: 10,
    },
    price: {
        fontSize: 16,
        fontWeight: '700',
        color: '#000',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 60,
    },
    emptyText: {
        marginTop: 16,
        fontSize: 16,
        color: '#888',
        textAlign: 'center',
    },
});
