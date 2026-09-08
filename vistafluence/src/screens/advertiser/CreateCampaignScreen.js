import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  Alert, StatusBar, ActivityIndicator, Platform
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../../context/Themecontext';

const CATEGORIES = ['Fashion', 'Tech', 'Beauty', 'Food', 'Fitness', 'Travel', 'Gaming', 'Other'];
const API_BASE = 'https://vistafluenceapp.onrender.com/api';
async function postFormData(path, formData) {
  const AsyncStorage = require('@react-native-async-storage/async-storage').default;
  let token = await AsyncStorage.getItem('vistafluence_token');
  if (!token || token === 'undefined') return { success: false, message: "Session expired. Please Re-login." };
  if (token.startsWith('"') && token.endsWith('"')) token = token.slice(1, -1);

  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', API_BASE + path);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.onload = () => {
      const raw = xhr.responseText || '';
      console.log('[postFormData] status:', xhr.status, 'body:', raw.slice(0, 500));

      if (xhr.status < 200 || xhr.status >= 300) {
        let serverMessage = raw;
        try {
          const parsed = JSON.parse(raw);
          serverMessage = parsed.message || raw;
        } catch (_) {
        }
        resolve({ success: false, message: `Server error (${xhr.status}): ${serverMessage.slice(0, 200)}` });
        return;
      }

      try {
        resolve(JSON.parse(raw));
      } catch (_) {
        resolve({ success: false, message: "Server returned an unexpected (non-JSON) response." });
      }
    };

    xhr.onerror = () => {
      console.log('[postFormData] xhr onerror fired');
      resolve({ success: false, message: "Network error: could not reach the server." });
    };

    xhr.ontimeout = () => {
      console.log('[postFormData] xhr timed out');
      resolve({ success: false, message: "Request timed out. Server may be waking up — try again in a bit." });
    };

    xhr.timeout = 60000; 
    xhr.send(formData);
  });
}
const formatDate = (date) => {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

export default function CreateCampaignScreen({ navigation }) {
  const { G } = useTheme();

  const [form, setForm] = useState({
    title: '', description: '', budget: '', deadline: '', category: '', deliverables: '',
  });
  const [customCategory, setCustomCategory] = useState('');
  const [image, setImage] = useState(null);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [loading, setLoading] = useState(false);

  const [deadlineDate, setDeadlineDate] = useState(null);
  const [showPicker, setShowPicker] = useState(false);

  const update = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

  const handleSelectImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert("PERMISSION REQUIRED", "App needs storage permissions to select layouts.");
        return;
      }
      const response = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], allowsEditing: false, quality: 0.8,
      });
      if (response.canceled) return;
      if (response.assets && response.assets.length > 0) {
        const selectedAsset = response.assets[0];
        setImage({ uri: selectedAsset.uri, type: selectedAsset.mimeType || 'image/jpeg', fileName: selectedAsset.fileName || `campaign_${Date.now()}.jpg` });
        setImageUrlInput('');
      }
    } catch (err) {
      Alert.alert("SYSTEM FAULT", "Failed to launch native gallery module.");
    }
  };
  const handleValueChange = (event, selectedDate) => {
    setShowPicker(Platform.OS === 'ios');
    if (selectedDate) {
      setDeadlineDate(selectedDate);
      update('deadline', formatDate(selectedDate));
    }
  };

  const handleDismiss = () => {
    setShowPicker(false);
  };

  const handleCreateCampaign = async () => {
    const { title, description, budget, deadline, category, deliverables } = form;
    const finalCategory = category === 'Other' ? customCategory.trim() : category;

    if (!title.trim() || !budget.trim() || !finalCategory) {
      Alert.alert("VALIDATION ERROR", "Please provide Title, Budget, and Category.");
      return;
    }
    if (!deadlineDate) {
      Alert.alert("VALIDATION ERROR", "Please select a deadline date.");
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('budget', budget.trim());
    formData.append('deadline', deadline);
    formData.append('category', finalCategory);
    const parsedDeliverables = deliverables ? deliverables.split(',').map(item => item.trim()) : [];
    formData.append('deliverables', JSON.stringify(parsedDeliverables));
    if (image) {
      const fileUri = Platform.OS === 'ios' ? image.uri.replace('file://', '') : image.uri;
      formData.append('coverArt', { uri: fileUri, type: image.type, name: image.fileName });
    } else if (imageUrlInput.trim()) {
      formData.append('coverArt', imageUrlInput.trim());
    } else {
      formData.append('coverArt', 'https://picsum.photos/800/450');
    }
    const data = await postFormData('/campaigns', formData);
    setLoading(false);
    if (data.success) {
      Alert.alert("SUCCESS", "Campaign deployed successfully!");
      setForm({ title: '', description: '', budget: '', deadline: '', category: '', deliverables: '' });
      setCustomCategory('');
      setDeadlineDate(null);
      setImage(null);
      setImageUrlInput('');
      if (navigation) navigation.goBack();
    } else {
      Alert.alert("DEPLOYMENT FAILED", data.message || "Something went wrong.");
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: G.bg, paddingHorizontal: 20 }}>
      <StatusBar barStyle="light-content" />
      <View style={{ marginTop: 60, marginBottom: 30 }}>
        <Text style={{ fontSize: 32, fontWeight: '900', color: G.text, marginTop: 5 }}>
          LAUNCH <Text style={{ color: G.gold }}>CAMPAIGN</Text>
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>
        <TouchableOpacity
          style={{ width: '100%', height: 180, backgroundColor: G.bgCard, borderWidth: 1, borderColor: image ? G.teal : G.borderAlt, borderStyle: 'dashed', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 20, zIndex: 999 }}
          onPress={handleSelectImage} activeOpacity={0.7}>
          {image ? (
            <>
              <Text style={{ color: G.teal, fontSize: 30, fontWeight: '300' }}>✓</Text>
              <Text style={{ color: G.teal, fontSize: 12, fontWeight: '800', marginTop: 10, letterSpacing: 1 }}>ART READY TO DEPLOY</Text>
              <Text style={{ color: G.textSub, fontSize: 10, marginTop: 5 }}>{image.fileName ? image.fileName.slice(-25) : 'Image captured'}</Text>
            </>
          ) : (
            <>
              <Text style={{ color: G.gold, fontSize: 30, fontWeight: '300' }}>+</Text>
              <Text style={{ color: G.text, fontSize: 12, fontWeight: '800', marginTop: 10, letterSpacing: 1 }}>UPLOAD COVER ART</Text>
              <Text style={{ color: G.textSub, fontSize: 10, marginTop: 5 }}>16:9 recommended</Text>
            </>
          )}
        </TouchableOpacity>

        {!image && (
          <View style={{ marginBottom: 25 }}>
            <Text style={{ color: G.textSub, fontSize: 9, fontWeight: '800', marginBottom: 8, letterSpacing: 1 }}>IMAGE URL (OPTIONAL)</Text>
            <TextInput
              style={{ backgroundColor: G.bgCard, color: G.text, borderBottomWidth: 2, borderBottomColor: G.border, padding: 15, fontSize: 15, fontWeight: '600' }}
              placeholder="https://example.com/image.jpg"
              placeholderTextColor={G.textSub}
              value={imageUrlInput}
              onChangeText={setImageUrlInput}
              autoCapitalize="none"
              keyboardType="url"
            />
          </View>
        )}

        <View style={{ marginBottom: 35 }}>
          <Text style={{ color: G.gold, fontSize: 11, fontWeight: '900', marginBottom: 20, opacity: 0.8 }}>/ CORE_IDENTITY</Text>

          <Text style={{ color: G.textSub, fontSize: 9, fontWeight: '800', marginBottom: 8, letterSpacing: 1 }}>CAMPAIGN TITLE *</Text>
          <TextInput
            style={{ backgroundColor: G.bgCard, color: G.text, borderBottomWidth: 2, borderBottomColor: G.border, padding: 15, fontSize: 15, fontWeight: '600', marginBottom: 20 }}
            placeholder="e.g. AIR MAX URBAN SERIES"
            placeholderTextColor={G.textSub}
            value={form.title}
            onChangeText={v => update('title', v)}
          />

          <View style={{ flexDirection: 'row' }}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <Text style={{ color: G.textSub, fontSize: 9, fontWeight: '800', marginBottom: 8, letterSpacing: 1 }}>BUDGET (₹) *</Text>
              <TextInput
                style={{ backgroundColor: G.bgCard, color: G.text, borderBottomWidth: 2, borderBottomColor: G.border, padding: 15, fontSize: 15, fontWeight: '600' }}
                placeholder="15000" placeholderTextColor={G.textSub}
                keyboardType="numeric" value={form.budget}
                onChangeText={v => update('budget', v)}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: G.textSub, fontSize: 9, fontWeight: '800', marginBottom: 8, letterSpacing: 1 }}>DEADLINE *</Text>
              <TouchableOpacity onPress={() => setShowPicker(true)} activeOpacity={0.7}>
                <View pointerEvents="none">
                  <TextInput
                    style={{ backgroundColor: G.bgCard, color: G.text, borderBottomWidth: 2, borderBottomColor: G.border, padding: 15, fontSize: 15, fontWeight: '600' }}
                    placeholder="Select date" placeholderTextColor={G.textSub}
                    value={form.deadline}
                    editable={false}
                  />
                </View>
              </TouchableOpacity>
            </View>
          </View>

          {showPicker && (
            <DateTimePicker
              value={deadlineDate || new Date()}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              minimumDate={new Date()}
              onValueChange={handleValueChange}
              onDismiss={handleDismiss}
            />
          )}
        </View>

        {/* Category */}
        <View style={{ marginBottom: 35 }}>
          <Text style={{ color: G.gold, fontSize: 11, fontWeight: '900', marginBottom: 20, opacity: 0.8 }}>/ TARGET_NICHE</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {CATEGORIES.map(cat => (
              <TouchableOpacity
                key={cat}
                style={{ paddingHorizontal: 20, paddingVertical: 10, backgroundColor: form.category === cat ? G.gold : G.bgCard, marginRight: 10, borderWidth: 1, borderColor: form.category === cat ? G.gold : G.borderAlt, borderRadius: 8 }}
                onPress={() => update('category', cat)}>
                <Text style={{ color: form.category === cat ? G.bg : G.textSub, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' }}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {form.category === 'Other' && (
            <View style={{ marginTop: 15 }}>
              <Text style={{ color: G.textSub, fontSize: 9, fontWeight: '800', marginBottom: 8, letterSpacing: 1 }}>SPECIFY CATEGORY *</Text>
              <TextInput
                style={{ backgroundColor: G.bgCard, color: G.text, borderBottomWidth: 2, borderBottomColor: G.border, padding: 15, fontSize: 15, fontWeight: '600' }}
                placeholder="e.g. Home Decor"
                placeholderTextColor={G.textSub}
                value={customCategory}
                onChangeText={setCustomCategory}
              />
            </View>
          )}
        </View>

        {/* Description & Deliverables */}
        <View style={{ marginBottom: 35 }}>
          <Text style={{ color: G.gold, fontSize: 11, fontWeight: '900', marginBottom: 20, opacity: 0.8 }}>/ PROJECT_BRIEF</Text>

          <Text style={{ color: G.textSub, fontSize: 9, fontWeight: '800', marginBottom: 8, letterSpacing: 1 }}>DESCRIPTION</Text>
          <TextInput
            style={{ backgroundColor: G.bgCard, color: G.text, borderWidth: 1, borderColor: G.borderAlt, borderBottomWidth: 2, borderBottomColor: G.border, padding: 15, fontSize: 15, fontWeight: '600', marginBottom: 20, height: 120, textAlignVertical: 'top' }}
            placeholder="Outline the creative vision..."
            placeholderTextColor={G.textSub} multiline
            value={form.description} onChangeText={v => update('description', v)}
          />

          <Text style={{ color: G.textSub, fontSize: 9, fontWeight: '800', marginBottom: 8, letterSpacing: 1 }}>DELIVERABLES (Comma Separated)</Text>
          <TextInput
            style={{ backgroundColor: G.bgCard, color: G.text, borderWidth: 1, borderColor: G.borderAlt, borderBottomWidth: 2, borderBottomColor: G.border, padding: 15, fontSize: 15, fontWeight: '600', marginBottom: 20, height: 80, textAlignVertical: 'top' }}
            placeholder="e.g. 2 Reels, 1 Static Post"
            placeholderTextColor={G.textSub} multiline
            value={form.deliverables} onChangeText={v => update('deliverables', v)}
          />
        </View>

        {/* Launch Button */}
        <TouchableOpacity
          style={{ backgroundColor: G.gold, marginTop: 10, padding: 20, height: 60, justifyContent: 'center', borderRadius: 8, opacity: loading ? 0.7 : 1 }}
          activeOpacity={0.9} onPress={handleCreateCampaign} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={G.bg} />
          ) : (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: G.bg, fontWeight: '900', fontSize: 16, letterSpacing: 1 }}>INITIATE DEPLOYMENT</Text>
              <Text style={{ color: G.bg, fontSize: 20, fontWeight: '900' }}>→</Text>
            </View>
          )}
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}