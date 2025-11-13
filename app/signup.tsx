import { auth } from '@/firebase/firebase';
import { useRouter } from 'expo-router';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const SignUpScreen = () => {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);

  const validateEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const validatePhoneNumber = (phone: string) => {
    // Basic phone number validation - adjust based on your requirements
    const re = /^\+?[0-9]{10,15}$/;
    return re.test(phone);
  };

  const handleCreateAccount = async () => {
    if (!email || !password || !confirmPassword || !phoneNumber) {
      Alert.alert('Missing Information', 'Please fill in all fields to continue');
      return;
    }

    if (!validateEmail(email)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address (e.g., yourname@example.com)');
      return;
    }

    if (!validatePhoneNumber(phoneNumber)) {
      Alert.alert('Invalid Phone Number', 'Please enter a valid phone number with country code (e.g., +1234567890)');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Password Mismatch', 'The passwords you entered don\'t match. Please try again.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Weak Password', 'For your security, please choose a password with at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      // Create user with email/password
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      console.log('Account created for:', userCredential.user.email);
      
      Alert.alert(
        'Account Created Successfully!', 
        'Please sign in to verify your phone number.', 
        [
          { 
            text: 'Go to Sign In', 
            onPress: () => router.push({
              pathname: '/login',
              params: { 
                prefillEmail: email,
                phoneNumber: phoneNumber 
              }
            })
          }
        ]
      );
      
    } catch (error: any) {
      console.error('Signup error:', error);
      let errorMessage = 'We couldn\'t create your account. Please try again.';
      
      // Enhanced Firebase error handling
      switch (error.code) {
        case 'auth/email-already-in-use':
          errorMessage = 'This email is already registered. Try signing in instead.';
          break;
        case 'auth/invalid-email':
          errorMessage = 'Please enter a valid email address (e.g., yourname@example.com)';
          break;
        case 'auth/weak-password':
          errorMessage = 'For your security, please choose a password with at least 6 characters';
          break;
        case 'auth/operation-not-allowed':
          errorMessage = 'Email/password accounts are not enabled. Please contact support.';
          break;
        case 'auth/network-request-failed':
          errorMessage = 'Network error. Please check your internet connection and try again.';
          break;
        case 'auth/too-many-requests':
          errorMessage = 'Too many attempts. Please try again later or reset your password.';
          break;
        case 'auth/user-disabled':
          errorMessage = 'This account has been disabled. Please contact support.';
          break;
        default:
          errorMessage = error.message || 'An unexpected error occurred. Please try again.';
      }
      
      Alert.alert('Sign Up Error', errorMessage, [
        {
          text: 'OK',
          style: 'default',
        },
        error.code === 'auth/email-already-in-use'
          ? {
              text: 'Go to Sign In',
              onPress: () => router.push('/login'),
            }
          : null,
      ].filter(Boolean));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 40 : 0}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
        >
          <Image
            source={require('@/assets/images/restaurant4.jpeg')}
            style={styles.headerImage}
            resizeMode="cover"
          />

          <View style={styles.formContainer}>
            <Text style={styles.brand}>SmartDine</Text>
            <Text style={styles.title}>Join Our Community</Text>
            <Text style={styles.subtitle}>Create your account to discover amazing dining experiences</Text>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Your Email</Text>
              <TextInput
                placeholder="you@example.com"
                placeholderTextColor="#999"
                value={email}
                onChangeText={setEmail}
                style={styles.input}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Phone Number (for verification)</Text>
              <TextInput
                placeholder="+1234567890"
                placeholderTextColor="#999"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                style={styles.input}
                keyboardType="phone-pad"
                autoCapitalize="none"
                editable={!loading}
              />
              <Text style={styles.phoneNote}>Include country code. We'll send a verification code when you sign in.</Text>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Create Password</Text>
              <TextInput
                placeholder="At least 6 characters"
                placeholderTextColor="#999"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                style={styles.input}
                autoCapitalize="none"
                editable={!loading}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Confirm Password</Text>
              <TextInput
                placeholder="Type your password again"
                placeholderTextColor="#999"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                style={styles.input}
                autoCapitalize="none"
                editable={!loading}
              />
            </View>

            <TouchableOpacity 
              style={[
                styles.createButton,
                loading && styles.disabledButton
              ]} 
              onPress={handleCreateAccount}
              disabled={loading}
              activeOpacity={0.7}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.createText}>Get Started</Text>
              )}
            </TouchableOpacity>

            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>Already a member? </Text>
              <TouchableOpacity 
                onPress={() => router.push('/login')}
                disabled={loading}
              >
                <Text style={styles.loginLink}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#fff' 
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
  },
  headerImage: {
    width: '100%',
    height: 220,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  formContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
  },
  brand: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    color: '#8B2500',
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    color: '#666',
    marginBottom: 32,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 15,
    color: '#555',
    marginBottom: 8,
    fontWeight: '500',
    marginLeft: 4,
  },
  input: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ddd',
    color: '#333',
  },
  phoneNote: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    marginLeft: 4,
  },
  createButton: {
    backgroundColor: '#8B2500',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 24,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  disabledButton: {
    opacity: 0.7,
  },
  createText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  loginText: {
    color: '#666',
    fontSize: 16,
  },
  loginLink: {
    color: '#8B2500',
    fontWeight: '600',
    fontSize: 16,
  },
});

export default SignUpScreen;