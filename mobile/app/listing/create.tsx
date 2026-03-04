import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, SafeAreaView, Switch } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { IconSymbol } from '@/components/ui/icon-symbol';

export default function CreateListingScreen() {
    const router = useRouter();

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState('');
    const [isHourly, setIsHourly] = useState(false);

    const toggleHourly = () => setIsHourly(!isHourly);

    return (
        <SafeAreaView style={styles.container}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <IconSymbol name="chevron.left" size={28} color="#000" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Create a Listing</Text>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                {/* Title */}
                <Text style={styles.label}>Title</Text>
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        value={title}
                        onChangeText={setTitle}
                        placeholder=""
                    />
                </View>

                {/* Description */}
                <Text style={styles.label}>Description</Text>
                <View style={[styles.inputContainer, styles.textAreaContainer]}>
                    <TextInput
                        style={styles.textArea}
                        value={description}
                        onChangeText={setDescription}
                        placeholder=""
                        multiline
                        textAlignVertical="top"
                    />
                </View>

                {/* Price and Hourly toggle */}
                <Text style={styles.label}>Price</Text>
                <View style={styles.priceRow}>
                    <View style={styles.priceInputContainer}>
                        <TextInput
                            style={styles.input}
                            value={price}
                            onChangeText={setPrice}
                            placeholder=""
                            keyboardType="numeric"
                        />
                    </View>

                    <TouchableOpacity style={styles.checkboxContainer} onPress={toggleHourly} activeOpacity={0.8}>
                        <View style={[styles.checkbox, isHourly && styles.checkboxActive]}>
                            {isHourly && <IconSymbol name="checkmark" size={16} color="#000" />}
                        </View>
                        <Text style={styles.checkboxLabel}>/hour</Text>
                    </TouchableOpacity>
                </View>

                {/* Categories */}
                <Text style={styles.label}>Choose Categories</Text>
                <TouchableOpacity style={styles.addCategoryBtn} activeOpacity={0.8}>
                    <Text style={styles.addCategoryBtnText}>+</Text>
                </TouchableOpacity>

                {/* Images */}
                <Text style={styles.label}>Choose Images <Text style={styles.italicLabel}>(max 10)</Text></Text>
                <View style={styles.imagesSection}>
                    <View style={styles.imagePlaceholderPill} />
                    <TouchableOpacity style={styles.addImageBtn} activeOpacity={0.8}>
                        <Text style={styles.addImageBtnText}>+</Text>
                    </TouchableOpacity>
                </View>

            </ScrollView>

            {/* Post Button */}
            <View style={styles.footer}>
                <TouchableOpacity style={styles.postButton} activeOpacity={0.9}>
                    <Text style={styles.postButtonText}>Post to Hive</Text>
                </TouchableOpacity>
            </View>

        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 20,
    },
    backButton: {
        padding: 8,
        marginLeft: -8,
        marginRight: 8,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#000',
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingBottom: 40,
    },
    label: {
        fontSize: 16,
        fontWeight: '400',
        color: '#000',
        marginBottom: 8,
        marginTop: 20,
    },
    italicLabel: {
        fontStyle: 'italic',
        fontSize: 14,
    },
    inputContainer: {
        backgroundColor: '#D9D9D9',
        borderRadius: 12,
        height: 50,
        justifyContent: 'center',
        paddingHorizontal: 16,
    },
    input: {
        fontSize: 16,
        color: '#000',
    },
    textAreaContainer: {
        height: 120,
        paddingVertical: 12,
    },
    textArea: {
        flex: 1,
        fontSize: 16,
        color: '#000',
    },
    priceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 20,
    },
    priceInputContainer: {
        backgroundColor: '#D9D9D9',
        borderRadius: 12,
        height: 50,
        width: 100,
        justifyContent: 'center',
        paddingHorizontal: 16,
    },
    checkboxContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    checkbox: {
        width: 24,
        height: 24,
        borderWidth: 1.5,
        borderColor: '#5B9CFF', // slight blue border to match mock
        backgroundColor: '#D6E4FF', // light blue fill
        borderRadius: 4,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkboxActive: {
        backgroundColor: '#9AC1FF',
    },
    checkboxLabel: {
        fontSize: 16,
        color: '#000',
    },
    addCategoryBtn: {
        backgroundColor: '#ECAE14',
        borderRadius: 20,
        width: 100,
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
    },
    addCategoryBtnText: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold',
    },
    imagesSection: {
        marginTop: 8,
    },
    imagePlaceholderPill: {
        backgroundColor: '#E0E0E0',
        width: 70,
        height: 18,
        borderRadius: 10,
        marginBottom: 8,
    },
    addImageBtn: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    addImageBtnText: {
        fontSize: 32,
        fontWeight: '500',
        color: '#000',
    },
    footer: {
        paddingHorizontal: 24,
        paddingBottom: 30,
        paddingTop: 10,
    },
    postButton: {
        backgroundColor: '#ECAE14',
        borderRadius: 25,
        height: 50,
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
    },
    postButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
    },
});
