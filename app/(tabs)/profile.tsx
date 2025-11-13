import { auth, db, storage } from '@/firebase/firebase';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { signOut } from 'firebase/auth';
import { doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  TouchableOpacity,
  View
} from 'react-native';

const { height } = Dimensions.get('window');

const ProfileScreen = () => {
  const navigation = useNavigation();
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showAuthPopup, setShowAuthPopup] = useState(false);
  const [showHelpSupportModal, setShowHelpSupportModal] = useState(false);
  const [helpMessage, setHelpMessage] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [profileData, setProfileData] = useState({
    name: 'Guest User',
    email: 'guest@example.com',
    phone: '',
    photoUrl: require('@/assets/images/profile.png'),
    uid: ''
  });
  const [tempProfileData, setTempProfileData] = useState({ ...profileData });
  const [selectedImage, setSelectedImage] = useState(null);

  // Fetch user data from Firestore and set up real-time listener
  const fetchUserData = async (user: any) => {
    try {
      setLoading(true);
      const userRef = doc(db, 'users', user.uid);
      
      // Set up real-time listener
      const unsubscribe = onSnapshot(userRef, (docSnap) => {
        if (docSnap.exists()) {
          const userData = docSnap.data();
          updateProfileState(userData, user);
        } else {
          createNewUserDocument(userRef, user);
        }
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error fetching user data:', error);
      Alert.alert('Error', 'Failed to load user data');
    } finally {
      setLoading(false);
    }
  };

  const updateProfileState = (userData: any, user: any) => {
    const newProfileData = {
      name: userData.name || user.displayName || 'User',
      email: userData.email || user.email || '',
      phone: userData.phone || user.phoneNumber || '',
      photoUrl: userData.photoUrl ? { uri: userData.photoUrl } : require('@/assets/images/profile.png'),
      uid: user.uid
    };
    setProfileData(newProfileData);
    setTempProfileData(newProfileData);
    setSelectedImage(userData.photoUrl ? { uri: userData.photoUrl } : null);
  };

  const createNewUserDocument = async (userRef: any, user: any) => {
    try {
      await setDoc(userRef, {
        name: user.displayName || 'User',
        email: user.email || '',
        phone: user.phoneNumber || '',
        photoUrl: user.photoURL || '',
        createdAt: new Date()
      });
      updateProfileState({
        name: user.displayName || 'User',
        email: user.email || '',
        phone: user.phoneNumber || '',
        photoUrl: user.photoURL || ''
      }, user);
    } catch (error) {
      console.error('Error creating user document:', error);
    }
  };

  useEffect(() => {
    const unsubscribeAuth = auth.onAuthStateChanged((user) => {
      if (user) {
        setIsLoggedIn(true);
        const unsubscribeUser = fetchUserData(user);
        return () => {
          if (unsubscribeUser) unsubscribeUser();
        };
      } else {
        setIsLoggedIn(false);
        setProfileData({
          name: 'Guest User',
          email: 'guest@example.com',
          phone: '',
          photoUrl: require('@/assets/images/profile.png'),
          uid: ''
        });
        setSelectedImage(null);
        const timer = setTimeout(() => {
          setShowAuthPopup(true);
        }, 2000);
        return () => clearTimeout(timer);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'We need access to your photos to change your profile picture');
        return;
      }

      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0].uri) {
        const newImage = { uri: result.assets[0].uri };
        setSelectedImage(newImage);
        setTempProfileData({
          ...tempProfileData,
          photoUrl: newImage
        });
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const uploadImage = async (uri: string, userId: string) => {
    try {
      setUploadingImage(true);
      const response = await fetch(uri);
      const blob = await response.blob();
      const storageRef = ref(storage, `profilePictures/${userId}`);
      await uploadBytes(storageRef, blob);
      const downloadURL = await getDownloadURL(storageRef);
      setUploadingImage(false);
      ToastAndroid.show('Profile picture uploaded successfully!', ToastAndroid.SHORT);
      return downloadURL;
    } catch (error) {
      console.error('Error uploading image:', error);
      setUploadingImage(false);
      ToastAndroid.show('Failed to upload profile picture', ToastAndroid.SHORT);
      throw error;
    }
  };

  const handleSaveProfile = async () => {
    try {
      setLoading(true);
      let photoUrl = tempProfileData.photoUrl.uri || '';

      // Upload new image if it's different from the current one
      if (tempProfileData.photoUrl.uri && tempProfileData.photoUrl.uri !== profileData.photoUrl.uri) {
        photoUrl = await uploadImage(tempProfileData.photoUrl.uri, tempProfileData.uid);
      }

      // Update Firestore
      const userRef = doc(db, 'users', tempProfileData.uid);
      await updateDoc(userRef, {
        name: tempProfileData.name,
        email: tempProfileData.email,
        phone: tempProfileData.phone,
        photoUrl: photoUrl,
        updatedAt: new Date()
      });

      // Update the profile data with the new image
      setProfileData({
        ...tempProfileData,
        photoUrl: photoUrl ? { uri: photoUrl } : require('@/assets/images/profile.png')
      });
      
      setShowEditModal(false);
      ToastAndroid.show('Profile updated successfully!', ToastAndroid.SHORT);
    } catch (error) {
      console.error('Error saving profile:', error);
      ToastAndroid.show('Failed to update profile', ToastAndroid.SHORT);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setShowLogoutModal(false);
      ToastAndroid.show('You have been logged out', ToastAndroid.SHORT);
    } catch (error) {
      ToastAndroid.show('Failed to log out. Please try again.', ToastAndroid.SHORT);
    }
  };

  const handleOrderHistoryPress = () => {
    if (isLoggedIn) {
      navigation.navigate('orderhistory');
    } else {
      setShowAuthPopup(true);
    }
  };

  const handleSendHelpMessage = () => {
    // In a real app, you would send this message to your backend or email service
    // For this example, we'll just show a confirmation
    Alert.alert(
      'Message Sent',
      `Your message has been sent to saddamsaid2003@gmail.com. We'll get back to you soon!`,
      [{ text: 'OK', onPress: () => setShowHelpSupportModal(false) }]
    );
    setHelpMessage('');
  };

  const accountItems = [
    { id: '1', title: 'Edit Profile', icon: 'edit', action: () => isLoggedIn ? setShowEditModal(true) : setShowAuthPopup(true) },
    { id: '2', title: 'Payment Methods', icon: 'credit-card', action: () => isLoggedIn ? setShowPaymentModal(true) : setShowAuthPopup(true) },
    { id: '3', title: 'Order History', icon: 'history', action: handleOrderHistoryPress },
  ];

  const helpSupportItem = [
    { id: '4', title: 'Help & Support', icon: 'help', action: () => setShowHelpSupportModal(true) },
  ];

  const renderListItem = (item: any) => (
    <TouchableOpacity 
      key={item.id} 
      style={styles.listItem}
      onPress={item.action}
    >
      <View style={styles.listItemContent}>
        <MaterialIcons name={item.icon} size={24} color="#6B7280" />
        <Text style={styles.listItemText}>{item.title}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={24} color="#9CA3AF" />
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContainer}>
      {/* Profile Header */}
      <LinearGradient
        colors={['#966805ff', '#cf1919ff']}
        style={styles.profileHeader}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <TouchableOpacity 
          style={styles.profileImageContainer}
          onPress={isLoggedIn ? pickImage : () => setShowAuthPopup(true)}
        >
          <Image
            source={selectedImage || profileData.photoUrl}
            style={styles.profileImage}
          />
          {isLoggedIn && (
            <View style={styles.editIcon}>
              <MaterialIcons name="edit" size={18} color="#1F2937" />
            </View>
          )}
        </TouchableOpacity>
        <Text style={styles.profileName}>{profileData.name}</Text>
        <Text style={styles.profileEmail}>{profileData.email}</Text>
      </LinearGradient>

      {/* Account Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.sectionContent}>
          {accountItems.map(renderListItem)}
        </View>
      </View>

      {/* Help & Support Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Support</Text>
        <View style={styles.sectionContent}>
          {helpSupportItem.map(renderListItem)}
        </View>
      </View>

      {/* Login/Logout Button */}
      {isLoggedIn ? (
        <TouchableOpacity 
          style={styles.logoutButton}
          onPress={() => setShowLogoutModal(true)}
        >
          <Text style={styles.logoutButtonText}>Log Out</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity 
          style={styles.loginButton}
          onPress={() => navigation.navigate('login' as never)}
        >
          <Text style={styles.loginButtonText}>Log In</Text>
        </TouchableOpacity>
      )}

      {/* Authentication Popup */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showAuthPopup}
        onRequestClose={() => setShowAuthPopup(false)}
      >
        <View style={styles.centeredModalContainer}>
          <View style={styles.authPopup}>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setShowAuthPopup(false)}
            >
              <MaterialIcons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
            
            <MaterialIcons name="account-circle" size={60} color="#1F2937" style={styles.authIcon} />
            <Text style={styles.authTitle}>Welcome to SmartDine</Text>
            <Text style={styles.authText}>
              Please sign in or create an account to access all features.
            </Text>
            
            <View style={styles.authButtons}>
              <TouchableOpacity 
                style={[styles.authButton, styles.loginButton]}
                onPress={() => {
                  setShowAuthPopup(false);
                  navigation.navigate('login' as never);
                }}
              >
                <Text style={styles.authButtonText}>Log In</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.authButton, styles.signupButton]}
                onPress={() => {
                  setShowAuthPopup(false);
                  navigation.navigate('signup' as never);
                }}
              >
                <Text style={styles.authButtonText}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Profile Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showEditModal}
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setShowEditModal(false)}
            >
              <MaterialIcons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
            
            <Text style={styles.modalTitle}>Edit Profile</Text>
            
            <TouchableOpacity onPress={pickImage} disabled={uploadingImage}>
              <Image
                source={tempProfileData.photoUrl}
                style={[styles.profileImage, styles.modalProfileImage]}
              />
              <Text style={styles.changePhotoText}>
                {uploadingImage ? 'Uploading...' : 'Change Photo'}
              </Text>
            </TouchableOpacity>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={tempProfileData.name}
                onChangeText={(text) => setTempProfileData({...tempProfileData, name: text})}
                placeholder="Enter your full name"
              />
            </View>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Email</Text>
              <TextInput
                style={styles.input}
                value={tempProfileData.email}
                onChangeText={(text) => setTempProfileData({...tempProfileData, email: text})}
                keyboardType="email-address"
                placeholder="Enter your email"
              />
            </View>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Phone Number</Text>
              <TextInput
                style={styles.input}
                value={tempProfileData.phone}
                onChangeText={(text) => setTempProfileData({...tempProfileData, phone: text})}
                keyboardType="phone-pad"
                placeholder="Enter your phone number"
              />
            </View>

            <View style={styles.modalButtonContainer}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowEditModal(false)}
                disabled={loading}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSaveProfile}
                disabled={loading || uploadingImage}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={[styles.modalButtonText, { color: '#FFF' }]}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Payment Methods Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showPaymentModal}
        onRequestClose={() => setShowPaymentModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setShowPaymentModal(false)}
            >
              <MaterialIcons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
            
            <Text style={styles.modalTitle}>Payment Methods</Text>
            
            <View style={styles.paymentMethod}>
              <MaterialIcons name="payment" size={24} color="#6B7280" />
              <View style={styles.paymentDetails}>
                <Text style={styles.paymentTitle}>PayStack</Text>
                <Text style={styles.paymentSubtitle}>Secure online payment</Text>
              </View>
              <MaterialIcons name="check-circle" size={24} color="#10B981" />
            </View>
            <TouchableOpacity 
              style={styles.addPaymentButton}
              onPress={() => navigation.navigate('AddPaymentMethod' as never)}
            >
              <MaterialIcons name="add" size={24} color="#1F2937" />
              <Text style={styles.addPaymentText}>Add New Payment Method</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.modalButton, styles.fullWidthButton]}
              onPress={() => setShowPaymentModal(false)}
            >
              <Text style={styles.modalButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Logout Confirmation Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showLogoutModal}
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.centeredModalContainer}>
          <View style={styles.confirmationModal}>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setShowLogoutModal(false)}
            >
              <MaterialIcons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
            
            <Text style={styles.confirmationTitle}>Log Out?</Text>
            <Text style={styles.confirmationText}>Are you sure you want to log out of your account?</Text>
            
            <View style={styles.confirmationButtons}>
              <TouchableOpacity 
                style={[styles.confirmationButton, styles.cancelButton]}
                onPress={() => setShowLogoutModal(false)}
              >
                <Text style={[styles.confirmationButtonText, { color: '#1F2937' }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.confirmationButton, styles.logoutConfirmButton]}
                onPress={handleLogout}
              >
                <Text style={styles.confirmationButtonText}>Log Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Help & Support Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showHelpSupportModal}
        onRequestClose={() => setShowHelpSupportModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setShowHelpSupportModal(false)}
            >
              <MaterialIcons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
            
            <Text style={styles.modalTitle}>Help & Support</Text>
            
            <Text style={styles.helpText}>
              Have a question or need assistance? Send us a message and we'll get back to you as soon as possible.
            </Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Your Message</Text>
              <TextInput
                style={[styles.input, { height: 120, textAlignVertical: 'top' }]}
                value={helpMessage}
                onChangeText={setHelpMessage}
                placeholder="Type your message here..."
                multiline
              />
            </View>

            <TouchableOpacity 
              style={[styles.modalButton, styles.fullWidthButton, styles.saveButton]}
              onPress={handleSendHelpMessage}
              disabled={!helpMessage.trim()}
            >
              <Text style={[styles.modalButtonText, { color: '#FFF' }]}>Send Message</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  scrollContainer: {
    paddingBottom: 30,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  profileHeader: {
    paddingVertical: 30,
    alignItems: 'center',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 15,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  modalProfileImage: {
    alignSelf: 'center',
    marginBottom: 10,
  },
  editIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#FFF',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  changePhotoText: {
    color: '#3B82F6',
    textAlign: 'center',
    marginBottom: 20,
  },
  profileName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 5,
  },
  profileEmail: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
  },
  section: {
    marginBottom: 20,
    marginHorizontal: 15,
    backgroundColor: '#FFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    paddingVertical: 15,
    paddingHorizontal: 20,
    backgroundColor: '#F9FAFB',
  },
  sectionContent: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  listItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listItemText: {
    fontSize: 16,
    color: '#374151',
    marginLeft: 15,
  },
  logoutButton: {
    marginHorizontal: 15,
    marginTop: 20,
    paddingVertical: 15,
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
  },
  loginButton: {
    marginHorizontal: 15,
    marginTop: 20,
    paddingVertical: 15,
    backgroundColor: '#1F2937',
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  centeredModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    width: '100%',
    maxHeight: '90%',
  },
  confirmationModal: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 25,
    width: '85%',
  },
  authPopup: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 25,
    width: '85%',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 15,
    right: 15,
    zIndex: 1,
  },
  authIcon: {
    marginBottom: 15,
  },
  authTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 10,
    textAlign: 'center',
  },
  authText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 24,
  },
  authButtons: {
    width: '100%',
  },
  authButton: {
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  authButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  loginButton: {
    backgroundColor: '#1F2937',
  },
  signupButton: {
    backgroundColor: '#3B82F6',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 20,
    textAlign: 'center',
  },
  helpText: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 24,
  },
  inputContainer: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#F9FAFB',
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  modalButton: {
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    flex: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  fullWidthButton: {
    width: '100%',
    marginTop: 20,
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
    marginRight: 10,
  },
  saveButton: {
    backgroundColor: '#1F2937',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  paymentDetails: {
    flex: 1,
    marginLeft: 15,
  },
  paymentTitle: {
    fontSize: 16,
    color: '#1F2937',
  },
  paymentSubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 3,
  },
  addPaymentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    marginTop: 10,
  },
  addPaymentText: {
    fontSize: 16,
    color: '#1F2937',
    marginLeft: 15,
    fontWeight: '500',
  },
  confirmationTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 10,
    textAlign: 'center',
  },
  confirmationText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  confirmationButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  confirmationButton: {
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    flex: 1,
  },
  logoutConfirmButton: {
    backgroundColor: '#EF4444',
    marginLeft: 10,
  },
  confirmationButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ProfileScreen;