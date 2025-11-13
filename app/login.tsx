import { auth } from '@/firebase/firebase';
import { useRouter } from 'expo-router';
import {
  multiFactor,
  MultiFactorError,
  MultiFactorResolver,
  PhoneAuthProvider,
  PhoneMultiFactorGenerator,
  sendPasswordResetEmail,
  signInWithEmailAndPassword
} from 'firebase/auth';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

// Admin email list
const ADMIN_EMAILS = ['admin@example.com', 'superadmin@example.com'];

// Workaround for RecaptchaVerifier in React Native
class CustomRecaptchaVerifier {
  constructor(auth, containerId, options) {
    this.type = 'recaptcha';
    this.auth = auth;
    this.containerId = containerId;
    this.options = options;
  }

  verify() {
    return new Promise((resolve) => {
      // In a real app, you would implement actual recaptcha verification
      // For React Native, we'll simulate it
      resolve('fake-recaptcha-token');
    });
  }

  clear() {
    // Cleanup if needed
  }
}

const LoginScreen = () => {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  
  // 2FA states
  const [verificationId, setVerificationId] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [resolver, setResolver] = useState<MultiFactorResolver | null>(null);
  const recaptchaVerifier = useRef<any>(null);

  useEffect(() => {
    // Initialize custom recaptcha verifier
    if (auth) {
      recaptchaVerifier.current = new CustomRecaptchaVerifier(
        auth,
        'recaptcha-container',
        { size: 'invisible' }
      );
    }

    return () => {
      if (recaptchaVerifier.current) {
        recaptchaVerifier.current.clear();
      }
    };
  }, []);

  const validateEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const handleForgotPassword = async () => {
    if (!email) {
      Alert.alert('Email Required', 'Please enter your email address to reset your password');
      return;
    }

    if (!validateEmail(email)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address');
      return;
    }

    setForgotPasswordLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      Alert.alert(
        'Check Your Email',
        `We've sent a password reset link to ${email}. Please check your inbox and follow the instructions.`,
        [
          { 
            text: 'OK', 
            onPress: () => {
              setEmail('');
              setPassword('');
            }
          }
        ]
      );
    } catch (error: any) {
      let errorMessage = 'Failed to send reset email. Please try again.';
      switch (error.code) {
        case 'auth/user-not-found':
          errorMessage = 'No account found with this email address';
          break;
        case 'auth/invalid-email':
          errorMessage = 'The email address is not valid';
          break;
        case 'auth/too-many-requests':
          errorMessage = 'Too many attempts. Please try again later';
          break;
        default:
          errorMessage = error.message || errorMessage;
      }
      Alert.alert('Error', errorMessage);
    } finally {
      setForgotPasswordLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!verificationCode) {
      Alert.alert('Error', 'Please enter the verification code');
      return;
    }

    setVerificationLoading(true);
    try {
      if (resolver) {
        // User is resolving second factor during sign-in
        const credential = PhoneAuthProvider.credential(
          verificationId,
          verificationCode
        );
        await resolver.resolveSignIn(credential);
      } else {
        // User is enrolling new second factor
        const credential = PhoneAuthProvider.credential(verificationId, verificationCode);
        const multiFactorAssertion = PhoneMultiFactorGenerator.assertion(credential);
        await multiFactor(auth.currentUser!).enroll(multiFactorAssertion);
      }
      
      // Proceed with sign in after successful verification
      await completeSignIn();
    } catch (error: any) {
      Alert.alert('Verification Failed', error.message || 'Invalid verification code');
    } finally {
      setVerificationLoading(false);
      setVerificationCode('');
      setShowVerificationModal(false);
    }
  };

  const completeSignIn = async () => {
    const user = auth.currentUser;
    
    if (!user) {
      throw new Error('User not found');
    }

    if (isAdmin) {
      // Check if the email is in the admin list
      if (ADMIN_EMAILS.includes(user.email?.toLowerCase() || '')) {
        router.replace('/admin');
      } else {
        Alert.alert('Access Denied', 'You are not authorized as an admin');
        await auth.signOut();
      }
    } else {
      // Regular user flow
      router.replace('/(tabs)');
    }
  };

  const sendVerificationCode = async (phoneNumber: string) => {
    try {
      const provider = new PhoneAuthProvider(auth);
      const verificationId = await provider.verifyPhoneNumber(
        phoneNumber,
        recaptchaVerifier.current
      );
      setVerificationId(verificationId);
      setShowVerificationModal(true);
    } catch (error) {
      console.error('Error sending verification code:', error);
      Alert.alert('Error', 'Failed to send verification code. Please try again.');
      throw error;
    }
  };

  const handleSignIn = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }

    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Check if user has 2FA enrolled
      const enrolledFactors = multiFactor(user).enrolledFactors;
      
      if (enrolledFactors.length > 0) {
        // User has 2FA enabled, need to verify second factor
        const phoneInfoOptions = enrolledFactors.find(
          (factor) => factor.factorId === PhoneMultiFactorGenerator.FACTOR_ID
        );
        
        if (phoneInfoOptions) {
          // Send verification code to the enrolled phone number
          const phoneNumber = (phoneInfoOptions as any).phoneNumber;
          await sendVerificationCode(phoneNumber);
          return;
        }
      }
      
      // No 2FA enabled, proceed with sign in
      await completeSignIn();
    } catch (error: any) {
      if (error.code === 'auth/multi-factor-auth-required') {
        // User needs to verify second factor
        const mfaError = error as MultiFactorError;
        setResolver(mfaError.resolver);
        
        // Get the phone number from the resolver hints
        const phoneNumber = mfaError.resolver.hints[0].phoneNumber;
        await sendVerificationCode(phoneNumber);
      } else {
        let errorMessage = 'Failed to sign in. Please try again.';
        switch (error.code) {
          case 'auth/invalid-email':
            errorMessage = 'Invalid email address';
            break;
          case 'auth/user-not-found':
          case 'auth/wrong-password':
            errorMessage = 'Invalid email or password';
            break;
          case 'auth/too-many-requests':
            errorMessage = 'Too many attempts. Try again later';
            break;
          case 'auth/network-request-failed':
            errorMessage = 'Network error. Please check your connection';
            break;
          default:
            errorMessage = error.message || errorMessage;
        }
        Alert.alert('Login Error', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoidingView}
      >
        {/* Hidden container for recaptcha */}
        <View id="recaptcha-container" style={{ display: 'none' }} />
        
        <Image
          source={require('@/assets/images/restaurant3.jpeg')}
          style={styles.headerImage}
          resizeMode="cover"
        />

        <View style={styles.formContainer}>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Enter your credentials to continue</Text>

          <View style={styles.toggleContainer}>
            <TouchableOpacity
              style={[styles.toggleButton, !isAdmin && styles.activeToggle]}
              onPress={() => setIsAdmin(false)}
            >
              <Text style={[styles.toggleText, !isAdmin && styles.activeText]}>User</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleButton, isAdmin && styles.activeToggle]}
              onPress={() => setIsAdmin(true)}
            >
              <Text style={[styles.toggleText, isAdmin && styles.activeText]}>Admin</Text>
            </TouchableOpacity>
          </View>

          <TextInput
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
            editable={!loading && !forgotPasswordLoading}
          />
          <TextInput
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            style={styles.input}
            secureTextEntry
            autoCapitalize="none"
            editable={!loading && !forgotPasswordLoading}
          />

          <TouchableOpacity 
            onPress={handleForgotPassword} 
            disabled={forgotPasswordLoading}
          >
            {forgotPasswordLoading ? (
              <ActivityIndicator size="small" color="#8B2500" style={styles.forgotLoader} />
            ) : (
              <Text style={styles.forgotText}>Forgot Password?</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.signInButton, (loading || forgotPasswordLoading) && styles.disabledButton]}
            onPress={handleSignIn}
            disabled={loading || forgotPasswordLoading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.signInText}>Sign In</Text>
            )}
          </TouchableOpacity>

          <View style={styles.signUpContainer}>
            <Text style={styles.signUpText}>Don't have an account? </Text>
            <TouchableOpacity 
              onPress={() => router.push('/signup')}
              disabled={loading || forgotPasswordLoading}
            >
              <Text style={styles.link}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Verification Modal */}
        {showVerificationModal && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalContainer}>
              <Text style={styles.modalTitle}>Two-Step Verification</Text>
              <Text style={styles.modalSubtitle}>
                {resolver 
                  ? "We've sent a verification code to your registered phone number"
                  : "Please enter the verification code sent to your phone"}
              </Text>
              
              <TextInput
                placeholder="Verification Code"
                value={verificationCode}
                onChangeText={setVerificationCode}
                style={styles.modalInput}
                keyboardType="number-pad"
                autoFocus
              />
              
              <View style={styles.modalButtonContainer}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalCancelButton]}
                  onPress={() => {
                    setShowVerificationModal(false);
                    setVerificationCode('');
                    auth.signOut();
                  }}
                  disabled={verificationLoading}
                >
                  <Text style={styles.modalCancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalVerifyButton]}
                  onPress={handleVerifyCode}
                  disabled={verificationLoading}
                >
                  {verificationLoading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.modalButtonText}>Verify</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// ... (keep all the existing styles)
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  keyboardAvoidingView: { flex: 1 },
  headerImage: {
    width: '100%',
    height: 250,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  formContainer: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  title: { fontSize: 28, fontWeight: '700', color: '#333', marginBottom: 5 },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 25 },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#eee',
    overflow: 'hidden',
    marginBottom: 25,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  activeToggle: {
    backgroundColor: '#8B2500',
  },
  toggleText: {
    fontSize: 16,
    color: '#999',
    fontWeight: '500',
  },
  activeText: {
    color: '#fff',
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
    marginVertical: 10,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#eee',
    color: '#333',
  },
  forgotText: {
    color: '#8B2500',
    textAlign: 'right',
    marginVertical: 10,
    fontSize: 14,
  },
  forgotLoader: {
    alignSelf: 'flex-end',
    marginVertical: 10,
    marginRight: 10,
  },
  signInButton: {
    backgroundColor: '#8B2500',
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
    marginVertical: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  disabledButton: {
    opacity: 0.7,
  },
  signInText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  signUpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signUpText: {
    color: '#666',
    fontSize: 15,
  },
  link: {
    color: '#8B2500',
    fontWeight: '600',
    fontSize: 15,
  },
  // Modal styles
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
    color: '#333',
  },
  modalSubtitle: {
    fontSize: 16,
    marginBottom: 20,
    textAlign: 'center',
    color: '#666',
  },
  modalInput: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#eee',
    color: '#333',
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  modalCancelButton: {
    backgroundColor: '#f5f5f5',
  },
  modalVerifyButton: {
    backgroundColor: '#8B2500',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalCancelButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default LoginScreen;