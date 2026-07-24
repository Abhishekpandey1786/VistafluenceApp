import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  StatusBar, 
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  Modal
} from 'react-native';
import { useAuth } from '../../context/AuthContext';

const T = {
  black: '#0A0A0A',
  white: '#FFFFFF',
  gold: '#E8C87A',
  surface: '#161616',
  surfaceAlt: '#1E1E1E',
  border: 'rgba(255,255,255,0.08)',
  muted: 'rgba(255,255,255,0.38)',
  sub: 'rgba(255,255,255,0.6)',
  teal: '#00C9A7',
};

const AUTH_BASE = 'https://vistafluenceapp.onrender.com/api/auth';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ---- Forgot Password modal state (sab yahin, koi naya screen nahi) ----
  const [forgotVisible, setForgotVisible] = useState(false);
  const [step, setStep] = useState(1); // 1 = email daalo, 2 = OTP + new password
  const [resetEmail, setResetEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMsg, setForgotMsg] = useState('');

  const { login, loginContext = login } = useAuth();

  const handleLogin = async () => {
    if (!email || !password) {
      return Alert.alert('Error', 'Please fill all fields');
    }
    setIsSubmitting(true);
    try {
      const response = await fetch(`${AUTH_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const text = await response.text();
      let data;
      try { data = JSON.parse(text); } catch (e) {
        throw new Error('Server se galat response mila, dobara try karein');
      }

      if (response.status === 200 && data.success) {
        await login(data.token, data.user);
        Alert.alert('Success', `Welcome back, ${data.user.name}!`);
      } else {
        Alert.alert('Login Failed', data.message || 'Invalid Credentials');
      }
    } catch (error) {
      console.error('Fetch Error:', error);
      Alert.alert('Connection Error', error.message || 'Backend server tak request nahi pahonchi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openForgotModal = () => {
    setStep(1);
    setResetEmail(email || '');
    setOtp('');
    setNewPassword('');
    setForgotVisible(true);
  };

  const closeForgotModal = () => {
    setForgotVisible(false);
  };

  const handleSendOtp = async () => {
    if (!resetEmail) return Alert.alert('Error', 'Email daalein');
    setForgotLoading(true);
    setForgotMsg('OTP bhej rahe hain...');

    const wakeTimer = setTimeout(() => {
      setForgotMsg('Server start ho raha hai, thoda wait karein...');
    }, 3000);

    try {
      const response = await fetch(`${AUTH_BASE}/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail.trim() }),
      });

      const text = await response.text();
      let data;
      try { data = JSON.parse(text); } catch (e) {
        throw new Error('Server se galat response mila, dobara try karein');
      }

      if (response.ok && data.success) {
        Alert.alert('OTP Bheja Gaya', 'Apna email check karein');
        setStep(2);
      } else {
        Alert.alert('Error', data.message || 'Kuch galat ho gaya');
      }
    } catch (error) {
      console.error('Forgot Password Error:', error);
      Alert.alert('Connection Error', error.message || 'Server tak request nahi pahunchi');
    } finally {
      clearTimeout(wakeTimer);
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!otp || !newPassword) return Alert.alert('Error', 'Sabhi fields bharein');
    if (newPassword.length < 6) return Alert.alert('Error', 'Password kam se kam 6 characters ka ho');

    setForgotLoading(true);
    setForgotMsg('Password reset ho raha hai...');
    try {
      const response = await fetch(`${AUTH_BASE}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail.trim(), otp, newPassword }),
      });

      const text = await response.text();
      let data;
      try { data = JSON.parse(text); } catch (e) {
        throw new Error('Server se galat response mila, dobara try karein');
      }

      if (response.ok && data.success) {
        Alert.alert('Success', 'Password reset ho gaya! Ab naye password se login karein.');
        closeForgotModal();
      } else {
        Alert.alert('Error', data.message || 'OTP galat hai ya expire ho gaya');
      }
    } catch (error) {
      console.error('Reset Password Error:', error);
      Alert.alert('Connection Error', error.message || 'Server tak request nahi pahunchi');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={T.black} />
      
      <View style={s.blob1} />
      <View style={s.blob2} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scrollContainer} bounces={false} showsVerticalScrollIndicator={false}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
            <Text style={s.backText}>← Back</Text>
          </TouchableOpacity>

          <View style={s.header}>
            <Text style={s.title}>Welcome <Text style={{color: T.gold}}>Back</Text></Text>
            <Text style={s.subText}>Login to your creator dashboard</Text>
          </View>

          <View style={s.form}>
            <View style={s.inputGroup}>
              <Text style={s.label}>EMAIL ADDRESS</Text>
              <TextInput
                style={s.input}
                placeholder="name@example.com"
                placeholderTextColor={T.muted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isSubmitting}
              />
            </View>

            <View style={s.inputGroup}>
              <Text style={s.label}>PASSWORD</Text>
              <View style={s.passwordWrapper}>
                <TextInput
                  style={s.passwordInput}
                  placeholder="••••••••"
                  placeholderTextColor={T.muted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  editable={!isSubmitting}
                />
                <TouchableOpacity 
                  onPress={() => setShowPassword(!showPassword)} 
                  style={s.eyeBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Text style={s.eyeText}>{showPassword ? 'Hide' : 'Show'}</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity style={s.forgotBtn} onPress={openForgotModal}>
              <Text style={s.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={s.mainBtn} 
              onPress={handleLogin} 
              activeOpacity={0.8}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color={T.black} />
              ) : (
                <Text style={s.mainBtnText}>Login to Account —</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={s.dividerRow}>
            <View style={s.line} />
            <Text style={s.divText}>OR CONTINUE WITH</Text>
            <View style={s.line} />
          </View>

          <TouchableOpacity style={s.secondaryBtn}>
            <Text style={s.secondaryBtnText}>Google</Text>
          </TouchableOpacity>

          <TouchableOpacity style={s.footer} onPress={() => navigation.navigate('Signup')}>
            <Text style={s.footerText}>
              New here? <Text style={s.linkText}>Create an account</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ================= FORGOT PASSWORD MODAL (same file) ================= */}
      <Modal
        visible={forgotVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closeForgotModal}
      >
        <View style={s.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ width: '100%' }}>
            <View style={s.modalBox}>
              <TouchableOpacity onPress={closeForgotModal} style={s.modalClose}>
                <Text style={s.backText}>✕</Text>
              </TouchableOpacity>

              {step === 1 ? (
                <>
                  <Text style={s.modalTitle}>Reset Password</Text>
                  <Text style={s.subText}>Apna registered email daalein</Text>

                  <View style={[s.inputGroup, { marginTop: 20 }]}>
                    <Text style={s.label}>EMAIL ADDRESS</Text>
                    <TextInput
                      style={s.input}
                      placeholder="name@example.com"
                      placeholderTextColor={T.muted}
                      value={resetEmail}
                      onChangeText={setResetEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      editable={!forgotLoading}
                    />
                  </View>

                  <TouchableOpacity style={s.mainBtn} onPress={handleSendOtp} disabled={forgotLoading}>
                    {forgotLoading ? (
                      <ActivityIndicator color={T.black} />
                    ) : (
                      <Text style={s.mainBtnText}>Send OTP —</Text>
                    )}
                  </TouchableOpacity>
                  {forgotLoading ? <Text style={s.loadingHint}>{forgotMsg}</Text> : null}
                </>
              ) : (
                <>
                  <Text style={s.modalTitle}>Enter OTP</Text>
                  <Text style={s.subText}>{resetEmail} par bheja gaya code daalein</Text>

                  <View style={[s.inputGroup, { marginTop: 20 }]}>
                    <Text style={s.label}>OTP CODE</Text>
                    <TextInput
                      style={s.input}
                      placeholder="6-digit code"
                      placeholderTextColor={T.muted}
                      value={otp}
                      onChangeText={setOtp}
                      keyboardType="number-pad"
                      maxLength={6}
                      editable={!forgotLoading}
                    />
                  </View>

                  <View style={s.inputGroup}>
                    <Text style={s.label}>NEW PASSWORD</Text>
                    <TextInput
                      style={s.input}
                      placeholder="••••••••"
                      placeholderTextColor={T.muted}
                      value={newPassword}
                      onChangeText={setNewPassword}
                      secureTextEntry
                      autoCapitalize="none"
                      editable={!forgotLoading}
                    />
                  </View>

                  <TouchableOpacity style={s.mainBtn} onPress={handleResetPassword} disabled={forgotLoading}>
                    {forgotLoading ? (
                      <ActivityIndicator color={T.black} />
                    ) : (
                      <Text style={s.mainBtnText}>Reset Password —</Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => setStep(1)} style={{ marginTop: 16, alignItems: 'center' }}>
                    <Text style={s.forgotText}>← Email badlein / OTP dobara bhejein</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: T.black },
  scrollContainer: { flexGrow: 1, padding: 24, paddingTop: 40 },
  blob1: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: T.gold, opacity: 0.05, top: -50, right: -50 },
  blob2: { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: '#7B61FF', opacity: 0.05, bottom: 100, left: -50 },
  backBtn: { marginBottom: 32 },
  backText: { color: T.sub, fontSize: 14, fontWeight: '600' },
  header: { marginBottom: 40 },
  title: { fontSize: 32, fontWeight: '900', color: T.white, letterSpacing: -1 },
  subText: { fontSize: 14, color: T.sub, marginTop: 8 },
  form: { gap: 20 },
  inputGroup: { gap: 8 },
  label: { fontSize: 10, fontWeight: '800', color: T.muted, letterSpacing: 1 },
  input: {
    backgroundColor: T.surfaceAlt,
    borderRadius: 16,
    padding: 16,
    color: T.white,
    fontSize: 15,
    borderWidth: 1,
    borderColor: T.border,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.surfaceAlt,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: T.border,
  },
  passwordInput: { flex: 1, padding: 16, color: T.white, fontSize: 15 },
  eyeBtn: { paddingHorizontal: 16 },
  eyeText: { color: T.gold, fontSize: 12, fontWeight: '700' },
  forgotBtn: { alignSelf: 'flex-end', marginTop: -8 },
  forgotText: { color: T.gold, fontSize: 12, fontWeight: '700' },
  mainBtn: {
    backgroundColor: T.gold,
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 10,
    shadowColor: T.gold,
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
    height: 56,
    justifyContent: 'center',
  },
  mainBtnText: { color: T.black, fontWeight: '900', fontSize: 15 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 32 },
  line: { flex: 1, height: 1, backgroundColor: T.border },
  divText: { fontSize: 10, color: T.muted, fontWeight: '800' },
  secondaryBtn: {
    backgroundColor: T.surface,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: T.border,
  },
  secondaryBtnText: { color: T.white, fontWeight: '700' },
  footer: { marginTop: 'auto', alignItems: 'center', paddingVertical: 20 },
  footerText: { color: T.sub, fontSize: 14 },
  linkText: { color: T.white, fontWeight: '800' },

  // ---- Modal styles ----
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: T.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalClose: { alignSelf: 'flex-end', marginBottom: 8 },
  modalTitle: { fontSize: 22, fontWeight: '900', color: T.white },
  loadingHint: { color: T.sub, fontSize: 12, textAlign: 'center', marginTop: 12 },
});