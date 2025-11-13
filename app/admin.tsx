import { auth, db, storage } from '@/firebase/firebase';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, Timestamp, updateDoc } from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native';

// Admin email list
const ADMIN_EMAILS = ['admin@example.com', 'superadmin@example.com'];

// Color constants
const PRIMARY_COLOR = '#0b3266'; // Dark blue
const SECONDARY_COLOR = '#1565C0'; // Medium blue
const ACCENT_COLOR = '#2196F3'; // Light blue
const LIGHT_COLOR = '#E3F2FD'; // Very light blue
const WHITE = '#FFFFFF';
const SUCCESS_COLOR = '#4CAF50'; // Green
const ERROR_COLOR = '#F44336'; // Red

type OrderItem = {
  name: string;
  quantity: number;
  price: number;
};

type Order = {
  id: string;
  customerName: string;
  customerPhone: string;
  items: OrderItem[];
  total: number;
  status: 'Preparing' | 'Ready' | 'Served' | 'Cancelled';
  createdAt: Timestamp;
  tableNumber?: number;
  notes?: string;
};

type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: string;
  category: string;
  imageUrl?: string;
  createdAt?: Timestamp;
  isAvailable?: boolean;
};

type Reservation = {
  id: string;
  customerName: string;
  phoneNumber: string;
  email: string;
  tableNumber: number;
  numberOfPeople: number;
  reservationDate: string;
  reservationTime: string;
  specialRequests?: string;
  status: 'Confirmed' | 'Cancelled' | 'Completed';
  createdAt: Timestamp;
};

const CATEGORIES = ['Popular', 'Drinks', 'Desserts', 'Fast Food', 'Local Specials'];

export default function AdminDashboard() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [fetchingMenu, setFetchingMenu] = useState(false);
  const [fetchingReservations, setFetchingReservations] = useState(false);
  const [fetchingOrders, setFetchingOrders] = useState(false);
  
  // Check authentication on component mount
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // Check if the logged-in user is an admin
        const isAdminUser = ADMIN_EMAILS.includes(user.email?.toLowerCase() || '');
        setIsAdmin(isAdminUser);
        
        if (!isAdminUser) {
          // If not admin, redirect to login
          router.replace('/login');
        } else {
          // Only fetch data if admin
          fetchMenuItems();
          fetchReservations();
          fetchOrders();
        }
      } else {
        // If not logged in, redirect to login
        router.replace('/login');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // State for modals
  const [addItemModal, setAddItemModal] = useState(false);
  const [ordersModal, setOrdersModal] = useState(false);
  const [menuModal, setMenuModal] = useState(false);
  const [reservationsModal, setReservationsModal] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Animation
  const fadeAnim = useState(new Animated.Value(0))[0];

  // Form states
  const [image, setImage] = useState<string | null>(null);
  const [itemName, setItemName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [uploading, setUploading] = useState(false);

  // Data states
  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);

  // Fetch orders from Firestore
  const fetchOrders = async () => {
    try {
      setFetchingOrders(true);
      const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      
      const ordersData: Order[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        ordersData.push({
          id: doc.id,
          customerName: data.customerName || 'No name',
          customerPhone: data.customerPhone || '',
          items: data.items || [],
          total: data.total || 0,
          status: data.status || 'Preparing',
          createdAt: data.createdAt,
          tableNumber: data.tableNumber,
          notes: data.notes
        });
      });
      
      setOrders(ordersData);
    } catch (error) {
      console.error('Error fetching orders:', error);
      showToastMessage('Failed to load orders', 'error');
    } finally {
      setFetchingOrders(false);
    }
  };

  // Fetch menu items from Firestore
  const fetchMenuItems = async () => {
    try {
      setFetchingMenu(true);
      const q = query(collection(db, 'menuItems'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      
      const items: MenuItem[] = [];
      querySnapshot.forEach((doc) => {
        items.push({ 
          id: doc.id, 
          name: doc.data().name,
          description: doc.data().description,
          price: doc.data().price,
          category: doc.data().category,
          imageUrl: doc.data().imageUrl,
          isAvailable: doc.data().isAvailable ?? true
        });
      });
      
      setMenuItems(items);
    } catch (error) {
      console.error('Error fetching menu items:', error);
      showToastMessage('Failed to load menu items', 'error');
    } finally {
      setFetchingMenu(false);
    }
  };

  // Fetch reservations from Firestore
  const fetchReservations = async () => {
    try {
      setFetchingReservations(true);
      const q = query(collection(db, 'reservations'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      
      const reservationsData: Reservation[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        reservationsData.push({
          id: doc.id,
          customerName: data.customerName || 'No name',
          phoneNumber: data.phoneNumber || '',
          email: data.email || '',
          tableNumber: data.tableNumber || 0,
          numberOfPeople: data.numberOfPeople || 1,
          reservationDate: data.reservationDate || new Date().toISOString(),
          reservationTime: data.reservationTime || '12:00',
          specialRequests: data.specialRequests,
          status: data.status || 'Confirmed',
          createdAt: data.createdAt
        });
      });
      
      setReservations(reservationsData);
    } catch (error) {
      console.error('Error fetching reservations:', error);
      showToastMessage('Failed to load reservations', 'error');
    } finally {
      setFetchingReservations(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace('/login');
    } catch (error) {
      Alert.alert('Logout Error', 'Failed to logout. Please try again.');
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showToastMessage('Permission to access media library is required!', 'error');
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImage(result.assets[0].uri);
    }
  };

  const uploadImageAsync = async (uri: string) => {
    setUploading(true);
    setUploadProgress(0);
    
    try {
      const fileType = uri.split('.').pop()?.toLowerCase();
      if (!['jpg', 'jpeg', 'png'].includes(fileType || '')) {
        throw new Error('Only JPG/JPEG/PNG images are supported');
      }

      const filename = `menu-items/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileType}`;
      const storageRef = ref(storage, filename);
      const response = await fetch(uri);
      if (!response.ok) {
        throw new Error('Failed to fetch image');
      }
      const blob = await response.blob();
      
      return new Promise<string>((resolve, reject) => {
        const uploadTask = uploadBytesResumable(storageRef, blob);
        uploadTask.on('state_changed',
          (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            setUploadProgress(progress);
          },
          (error) => {
            reject(error);
          },
          async () => {
            try {
              const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
              resolve(downloadURL);
            } catch (error) {
              reject(error);
            }
          }
        );
      });
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const addMenuItem = async () => {
    if (!itemName || !price || !category) {
      showToastMessage('Please fill all required fields', 'error');
      return;
    }

    if (isNaN(Number(price))) {
      showToastMessage('Please enter a valid price', 'error');
      return;
    }

    try {
      setUploading(true);
      let imageUrl = null;
      
      if (image) {
        try {
          imageUrl = await uploadImageAsync(image);
        } catch (uploadError) {
          console.error('Image upload failed:', uploadError);
          showToastMessage('Failed to upload image', 'error');
          return;
        }
      }

      const newItem = {
        name: itemName.trim(),
        description: description.trim(),
        price: `Ksh ${Number(price).toFixed(2)}`,
        category,
        imageUrl,
        createdAt: Timestamp.now(),
        isAvailable: true
      };

      const docRef = await addDoc(collection(db, 'menuItems'), newItem);
      
      setMenuItems(prevItems => [
        { ...newItem, id: docRef.id },
        ...prevItems
      ]);
      
      setAddItemModal(false);
      resetForm();
      showToastMessage(`${itemName} added to menu successfully!`, 'success');
    } catch (error) {
      console.error('Error adding menu item:', error);
      showToastMessage('Failed to add menu item. Please try again.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const deleteMenuItem = async (id: string) => {
    Alert.alert(
      'Delete Item',
      'Are you sure you want to delete this menu item?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const deletedItem = menuItems.find(item => item.id === id);
              
              if (deletedItem?.imageUrl) {
                try {
                  const url = deletedItem.imageUrl;
                  const pathStart = url.indexOf('/o/') + 3;
                  const pathEnd = url.indexOf('?');
                  const filePath = decodeURIComponent(url.substring(pathStart, pathEnd));
                  const imageRef = ref(storage, filePath);
                  await deleteObject(imageRef);
                } catch (storageError) {
                  console.error('Error deleting image from storage:', storageError);
                }
              }
              
              await deleteDoc(doc(db, 'menuItems', id));
              setMenuItems(prevItems => prevItems.filter(item => item.id !== id));
              showToastMessage(`${deletedItem?.name} deleted successfully`, 'success');
            } catch (error) {
              console.error('Error deleting menu item:', error);
              showToastMessage('Failed to delete menu item', 'error');
            }
          },
        },
      ]
    );
  };

  const cancelReservation = async (id: string) => {
    Alert.alert(
      'Cancel Reservation',
      'Are you sure you want to cancel this reservation?',
      [
        {
          text: 'No',
          style: 'cancel',
        },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'reservations', id));
              setReservations(prev => prev.filter(res => res.id !== id));
              showToastMessage('Reservation cancelled successfully', 'success');
            } catch (error) {
              console.error('Error cancelling reservation:', error);
              showToastMessage('Failed to cancel reservation', 'error');
            }
          },
        },
      ]
    );
  };

  const updateOrderStatus = async (id: string, status: Order['status']) => {
    try {
      await updateDoc(doc(db, 'orders', id), {
        status: status
      });
      
      setOrders(orders.map(order => 
        order.id === id ? { ...order, status } : order
      ));
      showToastMessage(`Order status updated to ${status}`, 'success');
    } catch (error) {
      console.error('Error updating order status:', error);
      showToastMessage('Failed to update order status', 'error');
    }
  };

  const resetForm = () => {
    setItemName('');
    setDescription('');
    setPrice('');
    setCategory('');
    setImage(null);
    setUploadProgress(0);
  };

  const getReservationStatusColor = (status: Reservation['status']) => {
    switch (status) {
      case 'Confirmed': return '#66BB6A';
      case 'Cancelled': return '#EF5350';
      case 'Completed': return '#2196F3';
      default: return '#BDBDBD';
    }
  };

  const selectCategory = (selectedCategory: string) => {
    setCategory(selectedCategory);
    setCategoryDropdownOpen(false);
  };

  const showToastMessage = (message: string, type: 'success' | 'error') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      easing: Easing.ease,
      useNativeDriver: true,
    }).start(() => {
      setTimeout(() => {
        hideToast();
      }, 3000);
    });
  };

  const hideToast = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 300,
      easing: Easing.ease,
      useNativeDriver: true,
    }).start(() => {
      setShowToast(false);
    });
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'N/A';
    try {
      const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' };
      return new Date(dateString).toLocaleDateString(undefined, options);
    } catch (error) {
      console.error('Error formatting date:', error);
      return dateString;
    }
  };

  const formatTime = (timeString: string | undefined) => {
    if (!timeString) return 'N/A';
    try {
      const [hours, minutes] = timeString.split(':');
      const hourNum = parseInt(hours, 10);
      const period = hourNum >= 12 ? 'PM' : 'AM';
      const displayHour = hourNum % 12 || 12;
      return `${displayHour}:${minutes} ${period}`;
    } catch (error) {
      console.error('Error formatting time:', error);
      return timeString;
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={PRIMARY_COLOR} />
        <Text style={styles.loadingText}>Checking authentication...</Text>
      </View>
    );
  }

  if (!isAdmin) {
    return (
      <View style={[styles.container, styles.unauthorizedContainer]}>
        <Text style={styles.unauthorizedText}>Unauthorized Access</Text>
        <Text style={styles.unauthorizedSubtext}>You don't have permission to view this page</Text>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Back to Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Toast Notification */}
      {showToast && (
        <Animated.View 
          style={[
            styles.toastContainer,
            { 
              backgroundColor: toastType === 'success' ? SUCCESS_COLOR : ERROR_COLOR,
              opacity: fadeAnim,
              transform: [{
                translateY: fadeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-50, 0]
                })
              }]
            }
          ]}
        >
          <Text style={styles.toastText}>{toastMessage}</Text>
          <TouchableOpacity onPress={hideToast}>
            <Ionicons name="close" size={20} color={WHITE} />
          </TouchableOpacity>
        </Animated.View>
      )}

      <ScrollView>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>SmartDine Admin</Text>
          <TouchableOpacity onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color={WHITE} />
          </TouchableOpacity>
        </View>

        {/* Summary Cards */}
        <View style={styles.summarySection}>
          <View style={styles.summaryCard}>
            <Text style={styles.cardTitle}>Total Orders</Text>
            <Text style={styles.cardValue}>{orders.length}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.cardTitle}>Reservations</Text>
            <Text style={styles.cardValue}>{reservations.length}</Text>
          </View>
          <View style={[styles.summaryCard, { width: '100%' }]}>
            <Text style={styles.cardTitle}>Menu Items</Text>
            <Text style={styles.cardValue}>{menuItems.length}</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        
        <TouchableOpacity style={styles.actionButton} onPress={() => setOrdersModal(true)}>
          <Text style={styles.actionText}>View Orders</Text>
          <Ionicons name="arrow-forward" size={18} color={PRIMARY_COLOR} />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.actionButton} onPress={() => setMenuModal(true)}>
          <Text style={styles.actionText}>Manage Menu</Text>
          <Ionicons name="arrow-forward" size={18} color={PRIMARY_COLOR} />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.actionButton} onPress={() => setReservationsModal(true)}>
          <Text style={styles.actionText}>View Reservations</Text>
          <Ionicons name="arrow-forward" size={18} color={PRIMARY_COLOR} />
        </TouchableOpacity>

        {/* Add Item Button */}
        <TouchableOpacity style={styles.addButton} onPress={() => setAddItemModal(true)}>
          <Ionicons name="add-circle" size={20} color={WHITE} />
          <Text style={styles.addButtonText}>Add New Menu Item</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal: Add New Item */}
      <Modal visible={addItemModal} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <ScrollView>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Add New Menu Item</Text>
                <TouchableOpacity onPress={() => setAddItemModal(false)}>
                  <Ionicons name="close" size={24} color={PRIMARY_COLOR} />
                </TouchableOpacity>
              </View>
              
              <TextInput 
                placeholder="Item Name*" 
                style={styles.input} 
                value={itemName}
                onChangeText={setItemName}
                placeholderTextColor="#888"
              />
              
              <TextInput 
                placeholder="Description" 
                style={styles.inputLarge} 
                multiline 
                numberOfLines={4} 
                value={description}
                onChangeText={setDescription}
                placeholderTextColor="#888"
              />
              
              <TouchableWithoutFeedback onPress={() => setCategoryDropdownOpen(!categoryDropdownOpen)}>
                <View style={styles.input}>
                  <Text style={category ? { color: PRIMARY_COLOR } : { color: '#888' }}>
                    {category || 'Select Category*'}
                  </Text>
                </View>
              </TouchableWithoutFeedback>
              
              {categoryDropdownOpen && (
                <View style={styles.dropdown}>
                  {CATEGORIES.map((cat) => (
                    <TouchableOpacity 
                      key={cat} 
                      style={styles.dropdownItem}
                      onPress={() => selectCategory(cat)}
                    >
                      <Text style={{ color: PRIMARY_COLOR }}>{cat}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              
              <TextInput 
                placeholder="Price* (e.g. 450)" 
                keyboardType="numeric" 
                style={styles.input} 
                value={price}
                onChangeText={setPrice}
                placeholderTextColor="#888"
              />

              <TouchableOpacity style={styles.uploadBox} onPress={pickImage} disabled={uploading}>
                {uploading ? (
                  <View style={styles.uploadProgressContainer}>
                    <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                    <Text style={styles.uploadProgressText}>
                      Uploading... {Math.round(uploadProgress)}%
                    </Text>
                  </View>
                ) : image ? (
                  <Image source={{ uri: image }} style={styles.imagePreview} />
                ) : (
                  <>
                    <Ionicons name="cloud-upload-outline" size={32} color={PRIMARY_COLOR} />
                    <Text style={{ color: '#888', marginTop: 8 }}>Tap to upload image</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.submitButton, uploading && { opacity: 0.7 }]} 
                onPress={addMenuItem}
                disabled={uploading}
              >
                <Text style={styles.submitText}>
                  {uploading ? 'Uploading...' : 'Add Item'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal: View Orders */}
      <Modal visible={ordersModal} animationType="slide" transparent>
        <View style={styles.fullModalContainer}>
          <View style={styles.fullModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Current Orders</Text>
              <TouchableOpacity onPress={() => setOrdersModal(false)}>
                <Ionicons name="close" size={24} color={PRIMARY_COLOR} />
              </TouchableOpacity>
            </View>
            
            {fetchingOrders ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                <Text style={styles.loadingText}>Loading orders...</Text>
              </View>
            ) : (
              <FlatList
                data={orders}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <View style={styles.orderCard}>
                    <View style={styles.orderHeader}>
                      <Text style={styles.orderName}>{item.customerName}</Text>
                      <Text style={styles.orderTime}>
                        {item.createdAt?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    </View>
                    
                    <Text style={styles.orderPhone}>Phone: {item.customerPhone}</Text>
                    
                    {item.tableNumber && (
                      <Text style={styles.orderTable}>Table: {item.tableNumber}</Text>
                    )}
                    
                    <View style={styles.orderItemsContainer}>
                      {item.items.map((menuItem, index) => (
                        <View key={index} style={styles.orderItemRow}>
                          <Text style={styles.orderItemName}>
                            {menuItem.name} × {menuItem.quantity}
                          </Text>
                          <Text style={styles.orderItemPrice}>
                            Ksh {(menuItem.price * menuItem.quantity).toFixed(2)}
                          </Text>
                        </View>
                      ))}
                    </View>
                    
                    {item.notes && (
                      <Text style={styles.orderNotes}>Notes: {item.notes}</Text>
                    )}
                    
                    <View style={styles.orderFooter}>
                      <Text style={styles.orderTotal}>Total: Ksh {item.total.toFixed(2)}</Text>
                      <View style={[
                        styles.statusBadge,
                        { 
                          backgroundColor: item.status === 'Preparing' ? '#FFA726' : 
                                          item.status === 'Ready' ? '#66BB6A' : 
                                          item.status === 'Cancelled' ? ERROR_COLOR : '#BDBDBD' 
                        }
                      ]}>
                        <Text style={styles.statusText}>{item.status}</Text>
                      </View>
                    </View>
                    
                    {item.status !== 'Served' && item.status !== 'Cancelled' && (
                      <View style={styles.orderActions}>
                        <TouchableOpacity 
                          style={[styles.statusButton, { backgroundColor: '#FFA726' }]}
                          onPress={() => updateOrderStatus(item.id, 'Preparing')}
                        >
                          <Text style={styles.statusButtonText}>Preparing</Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity 
                          style={[styles.statusButton, { backgroundColor: '#66BB6A' }]}
                          onPress={() => updateOrderStatus(item.id, 'Ready')}
                        >
                          <Text style={styles.statusButtonText}>Ready</Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity 
                          style={[styles.statusButton, { backgroundColor: '#BDBDBD' }]}
                          onPress={() => updateOrderStatus(item.id, 'Served')}
                        >
                          <Text style={styles.statusButtonText}>Served</Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity 
                          style={[styles.statusButton, { backgroundColor: ERROR_COLOR }]}
                          onPress={() => updateOrderStatus(item.id, 'Cancelled')}
                        >
                          <Text style={styles.statusButtonText}>Cancel</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                )}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Ionicons name="receipt-outline" size={48} color="#ccc" />
                    <Text style={styles.emptyText}>No orders found</Text>
                  </View>
                }
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Modal: Manage Menu */}
      <Modal visible={menuModal} animationType="slide" transparent>
        <View style={styles.fullModalContainer}>
          <View style={styles.fullModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Menu Items</Text>
              <TouchableOpacity onPress={() => setMenuModal(false)}>
                <Ionicons name="close" size={24} color={PRIMARY_COLOR} />
              </TouchableOpacity>
            </View>
            
            {fetchingMenu ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                <Text style={styles.loadingText}>Loading menu items...</Text>
              </View>
            ) : (
              <FlatList
                data={menuItems}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <View style={styles.menuItemCard}>
                    {item.imageUrl && (
                      <Image source={{ uri: item.imageUrl }} style={styles.menuItemImage} />
                    )}
                    <View style={styles.menuItemDetails}>
                      <Text style={styles.menuItemName}>{item.name}</Text>
                      <Text style={styles.menuItemDescription}>{item.description}</Text>
                      <Text style={styles.menuItemPrice}>{item.price}</Text>
                      <Text style={styles.menuItemCategory}>{item.category}</Text>
                    </View>
                    <TouchableOpacity 
                      style={styles.menuItemDelete}
                      onPress={() => deleteMenuItem(item.id)}
                    >
                      <Ionicons name="trash" size={20} color={ERROR_COLOR} />
                    </TouchableOpacity>
                  </View>
                )}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Ionicons name="fast-food-outline" size={48} color="#ccc" />
                    <Text style={styles.emptyText}>No menu items found</Text>
                  </View>
                }
                ListFooterComponent={
                  <TouchableOpacity 
                    style={styles.addButton} 
                    onPress={() => {
                      setMenuModal(false);
                      setAddItemModal(true);
                    }}
                  >
                    <Ionicons name="add-circle" size={20} color={WHITE} />
                    <Text style={styles.addButtonText}>Add New Item</Text>
                  </TouchableOpacity>
                }
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Modal: View Reservations */}
      <Modal visible={reservationsModal} animationType="slide" transparent>
        <View style={styles.fullModalContainer}>
          <View style={styles.fullModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reservations</Text>
              <TouchableOpacity onPress={() => setReservationsModal(false)}>
                <Ionicons name="close" size={24} color={PRIMARY_COLOR} />
              </TouchableOpacity>
            </View>
            
            {fetchingReservations ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                <Text style={styles.loadingText}>Loading reservations...</Text>
              </View>
            ) : (
              <FlatList
                data={reservations}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <View style={styles.reservationCard}>
                    <View style={styles.reservationHeader}>
                      <Text style={styles.reservationName}>{item.customerName || 'No name'}</Text>
                      <View style={[
                        styles.reservationStatusBadge,
                        { backgroundColor: getReservationStatusColor(item.status) }
                      ]}>
                        <Text style={styles.reservationStatusText}>{item.status}</Text>
                      </View>
                    </View>
                    
                    <View style={styles.reservationDetails}>
                      <View style={styles.reservationDetailRow}>
                        <Ionicons name="calendar" size={16} color="#666" style={styles.reservationIcon} />
                        <Text style={styles.reservationDetailText}>
                          {item.reservationDate ? formatDate(item.reservationDate) : 'Date not set'} at {formatTime(item.reservationTime)}
                        </Text>
                      </View>
                      
                      <View style={styles.reservationDetailRow}>
                        <Ionicons name="people" size={16} color="#666" style={styles.reservationIcon} />
                        <Text style={styles.reservationDetailText}>
                          {item.numberOfPeople || 0} {item.numberOfPeople === 1 ? 'person' : 'people'} • 
                          {item.tableNumber ? `Table ${item.tableNumber}` : 'Table not assigned'}
                        </Text>
                      </View>
                      
                      <View style={styles.reservationDetailRow}>
                        <Ionicons name="call" size={16} color="#666" style={styles.reservationIcon} />
                        <Text style={styles.reservationDetailText}>
                          {item.phoneNumber || 'Phone not provided'}
                        </Text>
                      </View>
                      
                      <View style={styles.reservationDetailRow}>
                        <Ionicons name="mail" size={16} color="#666" style={styles.reservationIcon} />
                        <Text style={styles.reservationDetailText}>
                          {item.email || 'Email not provided'}
                        </Text>
                      </View>
                      
                      {item.specialRequests && (
                        <View style={styles.reservationDetailRow}>
                          <Ionicons name="document-text" size={16} color="#666" style={styles.reservationIcon} />
                          <Text style={styles.reservationDetailText}>
                            {item.specialRequests}
                          </Text>
                        </View>
                      )}
                    </View>
                    
                    {item.status === 'Confirmed' && (
                      <TouchableOpacity 
                        style={styles.cancelReservationButton}
                        onPress={() => cancelReservation(item.id)}
                      >
                        <Text style={styles.cancelReservationButtonText}>Cancel Reservation</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Ionicons name="restaurant-outline" size={48} color="#ccc" />
                    <Text style={styles.emptyText}>No reservations found</Text>
                  </View>
                }
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  // Main container
  container: {
    flex: 1,
    backgroundColor: '#70c6eeda',
  },
  
  // Loading states
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
    color: PRIMARY_COLOR,
    fontSize: 16,
  },
  unauthorizedContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  unauthorizedText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: ERROR_COLOR,
    marginBottom: 10,
  },
  unauthorizedSubtext: {
    fontSize: 16,
    color: '#555',
    marginBottom: 30,
    textAlign: 'center',
  },

  // Empty state
  emptyContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
    marginTop: 16,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: PRIMARY_COLOR,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: WHITE,
  },

  // Summary cards
  summarySection: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    padding: 15,
    marginBottom: 10,
  },
  summaryCard: {
    width: '48%',
    backgroundColor: WHITE,
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  cardTitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  cardValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: PRIMARY_COLOR,
  },

  // Sections
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: PRIMARY_COLOR,
    marginHorizontal: 20,
    marginBottom: 15,
    marginTop: 10,
  },

  // Action buttons
  actionButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: WHITE,
    padding: 18,
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  actionText: {
    fontSize: 16,
    color: PRIMARY_COLOR,
    fontWeight: '500',
  },

  // Add button
  addButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: SECONDARY_COLOR,
    padding: 15,
    margin: 20,
    borderRadius: 10,
    elevation: 3,
  },
  addButtonText: {
    color: WHITE,
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },

  // Logout button
  logoutButton: {
    backgroundColor: PRIMARY_COLOR,
    padding: 12,
    borderRadius: 8,
    width: '60%',
    alignItems: 'center',
  },
  logoutButtonText: {
    color: WHITE,
    fontWeight: '500',
  },

  // Modals
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: WHITE,
    margin: 20,
    borderRadius: 15,
    maxHeight: '80%',
    paddingBottom: 20,
  },
  fullModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  fullModalContent: {
    flex: 1,
    backgroundColor: WHITE,
    marginTop: 50,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 15,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: PRIMARY_COLOR,
  },
  // Form elements
  input: {
    backgroundColor: '#f9f9f9',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
    padding: 15,
    marginHorizontal: 20,
    marginBottom: 15,
    fontSize: 16,
  },
  inputLarge: {
    backgroundColor: '#f9f9f9',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
    padding: 15,
    marginHorizontal: 20,
    marginBottom: 15,
    fontSize: 16,
    height: 100,
    textAlignVertical: 'top',
  },
  dropdown: {
    backgroundColor: WHITE,
    borderRadius: 8,
    marginHorizontal: 20,
    marginBottom: 15,
    elevation: 5,
    maxHeight: 200,
  },
  dropdownItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  uploadBox: {
    height: 150,
    backgroundColor: '#f9f9f9',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
    marginHorizontal: 20,
    marginBottom: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadProgressContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadProgressText: {
    marginTop: 10,
    color: PRIMARY_COLOR,
    fontWeight: '500',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  submitButton: {
    backgroundColor: PRIMARY_COLOR,
    padding: 15,
    borderRadius: 8,
    marginHorizontal: 20,
    alignItems: 'center',
  },
  submitText: {
    color: WHITE,
    fontSize: 16,
    fontWeight: '500',
  },

  // Order cards
  orderCard: {
    backgroundColor: WHITE,
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  orderName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: PRIMARY_COLOR,
  },
  orderTime: {
    fontSize: 14,
    color: '#666',
  },
  orderItems: {
    fontSize: 14,
    color: '#555',
    marginBottom: 10,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: SECONDARY_COLOR,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusText: {
    color: WHITE,
    fontSize: 12,
    fontWeight: '500',
  },
  statusButton: {
    marginTop: 10,
    padding: 8,
    backgroundColor: LIGHT_COLOR,
    borderRadius: 6,
    alignItems: 'center',
  },
  statusButtonText: {
    color: PRIMARY_COLOR,
    fontWeight: '500',
  },

  // Menu items
  menuItemCard: {
    flexDirection: 'row',
    backgroundColor: WHITE,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    elevation: 1,
  },
  menuItemImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  menuItemDetails: {
    flex: 1,
    marginLeft: 12,
  },
  menuItemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: PRIMARY_COLOR,
    marginBottom: 4,
  },
  menuItemDescription: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
  },
  menuItemPrice: {
    fontSize: 15,
    fontWeight: '500',
    color: SECONDARY_COLOR,
  },
  menuItemCategory: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  menuItemDelete: {
    justifyContent: 'center',
    paddingLeft: 10,
  },

  // Reservation cards
  reservationCard: {
    backgroundColor: WHITE,
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    elevation: 2,
  },
  reservationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  reservationName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: PRIMARY_COLOR,
  },
  reservationStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  reservationStatusText: {
    color: WHITE,
    fontSize: 12,
    fontWeight: '500',
  },
  reservationDetails: {
    marginTop: 8,
  },
  reservationDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  reservationIcon: {
    marginRight: 8,
    width: 20,
    textAlign: 'center',
  },
  reservationDetailText: {
    fontSize: 14,
    color: '#555',
    flex: 1,
  },
  cancelReservationButton: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#FFEBEE',
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelReservationButtonText: {
    color: ERROR_COLOR,
    fontWeight: '500',
  },

  // Toast notification
  toastContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    padding: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 1000,
  },
  toastText: {
    color: WHITE,
    fontSize: 14,
    flex: 1,
  },
});