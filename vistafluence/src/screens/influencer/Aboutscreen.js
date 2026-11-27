import React, { useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, StatusBar, Linking, Alert, Platform, Animated,
} from 'react-native';
import Constants from 'expo-constants';
import { useTheme } from '../../context/Themecontext';

// ===== CONFIG =====
const APP_NAME      = 'Vistafluence';
const TAGLINE       = 'Where creators and brands collaborate';
const WEBSITE_URL   = 'https://vistafluence.com';           // replace
const PRIVACY_URL   = 'https://vistafluence.com/privacy';   // replace
const TERMS_URL     = 'https://vistafluence.com/terms';     // replace
const SUPPORT_EMAIL = 'inform@vistafluence.com';           // replace
const INSTAGRAM_URL = 'https://instagram.com/vistafluence'; // replace

const APP_VERSION = Constants.expoConfig?.version || '1.0.0';

const AUDIENCE = [
  { icon: '🎬', title: 'For Creators', text: 'Showcase your work, set your own rate and land paid collaborations.' },
  { icon: '🏢', title: 'For Brands',   text: 'Find the right creators for your campaign by niche, platform and budget.' },
];

const FEATURES = [
  { icon: '🎯', title: 'Smart matching',      text: 'Discover the right partners faster.' },
  { icon: '🤝', title: 'Direct collaboration', text: 'Work together with no middlemen.' },
  { icon: '💸', title: 'Transparent pricing',  text: 'Creators set their own rates.' },
  { icon: '🔒', title: 'Safe & secure',        text: 'Your account and data stay protected.' },
];

const LINKS = [
  { icon: '🌐', label: 'Website',          url: WEBSITE_URL },
  { icon: '🔒', label: 'Privacy Policy',   url: PRIVACY_URL },
  { icon: '📄', label: 'Terms of Service', url: TERMS_URL },
];

export default function AboutScreen({ navigation }) {
  const { G } = useTheme();
  const s = makeStyles(G);

  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade,  { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slide, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, [fade, slide]);

  const openLink = async (url) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Error', 'Could not open this link.');
    }
  };

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={s.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={s.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>About</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
        <Animated.View style={{ opacity: fade, transform: [{ translateY: slide }] }}>

          {/* Hero */}
          <View style={s.hero}>
            <View style={s.glowOuter} />
            <View style={s.glowInner} />
            <View style={s.logoBox}>
              <Text style={{ fontSize: 44 }}>🤝</Text>
            </View>
            <Text style={s.appName}>{APP_NAME}</Text>
            <Text style={s.tagline}>{TAGLINE}</Text>
            <View style={s.versionBadge}>
              <Text style={s.versionTxt}>Version {APP_VERSION}</Text>
            </View>
          </View>

          {/* Mission */}
          <View style={s.card}>
            <Text style={s.cardTitle}>Our mission</Text>
            <Text style={s.descText}>
              {APP_NAME} connects influencers and brands directly. We believe authentic
              partnerships drive real growth, so we make it simple to find each other,
              agree on a deal and get to work.
            </Text>
          </View>

          {/* Audience */}
          <View style={s.audienceRow}>
            {AUDIENCE.map((a) => (
              <View key={a.title} style={s.audienceCard}>
                <View style={s.audienceIcon}>
                  <Text style={{ fontSize: 22 }}>{a.icon}</Text>
                </View>
                <Text style={s.audienceTitle}>{a.title}</Text>
                <Text style={s.audienceText}>{a.text}</Text>
              </View>
            ))}
          </View>

          {/* Features */}
          <Text style={s.sectionLabel}>WHY {APP_NAME.toUpperCase()}</Text>
          <View style={s.card0}>
            {FEATURES.map((f, i) => (
              <View key={f.title} style={[s.featureRow, i < FEATURES.length - 1 && s.rowBorder]}>
                <View style={s.featureIcon}>
                  <Text style={{ fontSize: 18 }}>{f.icon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.featureTitle}>{f.title}</Text>
                  <Text style={s.featureText}>{f.text}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Links */}
          <Text style={s.sectionLabel}>MORE</Text>
          <View style={s.card0}>
            {LINKS.map((link, i) => (
              <TouchableOpacity
                key={link.label}
                style={[s.linkRow, i < LINKS.length - 1 && s.rowBorder]}
                onPress={() => openLink(link.url)}
                activeOpacity={0.7}
              >
                <View style={s.featureIcon}>
                  <Text style={{ fontSize: 16 }}>{link.icon}</Text>
                </View>
                <Text style={s.linkLabel}>{link.label}</Text>
                <Text style={s.chevron}>›</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Footer */}
          <View style={s.footer}>
            <Text style={s.footerTxt}>
              © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
            </Text>
            <Text style={s.footerSub}>
              {Platform.OS === 'ios' ? 'iOS' : 'Android'} • v{APP_VERSION}
            </Text>
          </View>

        </Animated.View>
      </ScrollView>
    </View>
  );
}

const makeStyles = (G) => StyleSheet.create({
  container:   { flex: 1, backgroundColor: G.bg },
  header:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 52, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: G.borderAlt },
  backBtn:     { width: 40, height: 40, justifyContent: 'center' },
  backIcon:    { fontSize: 22, color: G.gold },
  headerTitle: { fontSize: 18, fontWeight: '700', color: G.text },
  content:     { padding: 20, paddingBottom: 50 },

  hero:        { alignItems: 'center', paddingTop: 20, paddingBottom: 28 },
  glowOuter:   { position: 'absolute', top: 0, width: 190, height: 190, borderRadius: 95, backgroundColor: G.gold, opacity: 0.05 },
  glowInner:   { position: 'absolute', top: 24, width: 130, height: 130, borderRadius: 65, backgroundColor: G.gold, opacity: 0.08 },
  logoBox:     { width: 96, height: 96, borderRadius: 28, backgroundColor: G.goldFaint, borderWidth: 1.5, borderColor: G.gold, justifyContent: 'center', alignItems: 'center', marginTop: 20, marginBottom: 18 },
  appName:     { fontSize: 30, fontWeight: '900', color: G.gold, letterSpacing: -0.5 },
  tagline:     { fontSize: 14, color: G.textSub, marginTop: 6, textAlign: 'center' },
  versionBadge:{ marginTop: 14, backgroundColor: G.goldFaint, borderRadius: 20, borderWidth: 1, borderColor: G.border, paddingHorizontal: 14, paddingVertical: 5 },
  versionTxt:  { color: G.gold, fontSize: 12, fontWeight: '700' },

  card:        { backgroundColor: G.bgCard, borderRadius: 18, borderWidth: 1, borderColor: G.borderAlt, padding: 20 },
  card0:       { backgroundColor: G.bgCard, borderRadius: 18, borderWidth: 1, borderColor: G.borderAlt, overflow: 'hidden' },
  cardTitle:   { fontSize: 16, fontWeight: '800', color: G.text, marginBottom: 8 },
  descText:    { fontSize: 14, color: G.textSub, lineHeight: 22 },

  audienceRow: { flexDirection: 'row', gap: 12, marginTop: 14 },
  audienceCard:{ flex: 1, backgroundColor: G.bgCard, borderRadius: 18, borderWidth: 1, borderColor: G.borderAlt, padding: 16 },
  audienceIcon:{ width: 42, height: 42, borderRadius: 12, backgroundColor: G.goldFaint, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  audienceTitle:{ fontSize: 15, fontWeight: '800', color: G.text, marginBottom: 4 },
  audienceText:{ fontSize: 12, color: G.textSub, lineHeight: 18 },

  sectionLabel:{ fontSize: 11, fontWeight: '700', color: G.goldDim, letterSpacing: 1.5, marginBottom: 10, marginTop: 28 },
  rowBorder:   { borderBottomWidth: 1, borderBottomColor: G.borderAlt },

  featureRow:  { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 14 },
  featureIcon: { width: 38, height: 38, borderRadius: 11, backgroundColor: G.goldFaint, justifyContent: 'center', alignItems: 'center' },
  featureTitle:{ fontSize: 14, fontWeight: '700', color: G.text },
  featureText: { fontSize: 12, color: G.textSub, marginTop: 2, lineHeight: 17 },

  linkRow:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 14 },
  linkLabel:   { flex: 1, fontSize: 15, color: G.text, fontWeight: '600' },
  chevron:     { color: G.textSub, fontSize: 22 },

  footer:      { alignItems: 'center', marginTop: 34 },
  footerTxt:   { textAlign: 'center', color: G.textSub, fontSize: 12 },
  footerSub:   { textAlign: 'center', color: G.goldDim, fontSize: 11, marginTop: 4 },
});