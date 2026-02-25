import { useMemo, useState } from 'react';
import {
    StyleSheet,
    TextInput,
    FlatList,
    TouchableOpacity,
    Keyboard,
    useColorScheme,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';

const MOCK_LISTINGS = [
    { id: '1', title: 'Queen Bed frame - white', price: 100 },
    { id: '2', title: 'IKEA Bedframe Used', price: 45 },
    { id: '3', title: 'Black Double size Bedframe', price: 60 },
];

export default function SearchScreen() {
    const [searchQuery, setSearchQuery] = useState('');
    const colorScheme = useColorScheme();

    // Keep theme hook for future use (e.g., dark mode variants), but we currently follow Figma colors.
    useThemeColor({}, 'text');
    // Screenshot uses a warm, very light background.
    // Force the Figma background even if the device is in dark mode.
    const backgroundColor = '#F5F9EA';

    const ink = '#141413';

    const iconColor = colorScheme === 'dark' ? '#C7C7C7' : ink;
    const placeholderColor = colorScheme === 'dark' ? '#8A8A8A' : ink;

    const handleSearch = () => {
        Keyboard.dismiss();
    };

    const handleClear = () => {
        setSearchQuery('');
    };

    const filteredListings = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return MOCK_LISTINGS;
        return MOCK_LISTINGS.filter((l) => l.title.toLowerCase().includes(q));
    }, [searchQuery]);

    const renderListingItem = ({ item }: { item: typeof MOCK_LISTINGS[0] }) => (
        <View style={styles.listingItem}>
            <View style={styles.listingImagePlaceholder} />
            <View style={styles.listingRow}>
                <ThemedText style={styles.listingTitle} numberOfLines={2}>
                    {item.title}
                </ThemedText>
                <ThemedText style={styles.listingPrice}>${item.price}</ThemedText>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
            <View style={styles.header}>
                <View style={styles.searchBarContainer}>
                    <IconSymbol name="magnifyingglass" size={20} color={iconColor} style={styles.searchIcon} />
                    <TextInput
                        style={[styles.searchInput, { color: '#EEAC11' }]}
                        placeholder="Bedframe"
                        placeholderTextColor={placeholderColor}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        onSubmitEditing={handleSearch}
                        returnKeyType="search"
                        autoCapitalize="none"
                        autoCorrect={false}
                    />

                    {searchQuery.length > 0 ? (
                        <TouchableOpacity onPress={handleClear} style={styles.trailingButton} hitSlop={8}>
                            <IconSymbol name="xmark.circle.fill" size={18} color={iconColor} style={{ opacity: 0.6 }} />
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity onPress={handleSearch} style={styles.trailingButton} hitSlop={8}>
                            <IconSymbol name="mic" size={18} color={iconColor} style={{ opacity: 0.7 }} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <FlatList
                data={filteredListings}
                renderItem={renderListingItem}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <ThemedText style={{ opacity: 0.6 }}>No results found.</ThemedText>
                    </View>
                }
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        paddingHorizontal: 18,
        paddingBottom: 10,
        paddingTop: 8,
    },
    searchBarContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 28,
        paddingHorizontal: 14,
        height: 46,
        backgroundColor: '#F4F4F4',
        borderWidth: 2,
        borderColor: '#EEAC11',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 3,
    },
    searchIcon: {
        marginRight: 10,
        opacity: 0.8,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        height: '100%',
    },
    trailingButton: {
        paddingLeft: 10,
        paddingVertical: 6,
    },
    listContent: {
        paddingHorizontal: 18,
        paddingTop: 14,
        paddingBottom: 110, // space for floating tab bar
    },
    listingItem: {
        marginBottom: 26,
    },
    listingImagePlaceholder: {
        width: '100%',
        height: 140,
        borderRadius: 12,
        marginBottom: 12,
        backgroundColor: '#E3E3E3',
        borderWidth: 2,
        borderColor: '#141413',
    },
    listingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    listingTitle: {
        fontSize: 22,
        flex: 1,
        marginRight: 16,
        fontWeight: '600',
        color: '#EEAC11',
        // If Satoshi isn't loaded in the app yet, React Native will fall back gracefully.
        fontFamily: 'Satoshi',
    },
    listingPrice: {
        fontSize: 24,
        fontWeight: '600',
        color: '#141413',
    },
    emptyState: {
        paddingTop: 24,
        paddingHorizontal: 18,
    },
});
