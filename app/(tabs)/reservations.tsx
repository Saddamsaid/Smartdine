import { auth, db } from '@/firebase/firebase';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { addDoc, collection, doc, getDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

const { width } = Dimensions.get('window');

// Color scheme
const COLORS = {
  primary: '#FF6B6B',       // Vibrant coral
  primaryLight: '#FFE8E8',   // Light coral
  secondary: '#4A6FA5',     // Deep blue
  background: '#F8F9FA',    // Light background
  card: '#FFFFFF',          // White cards
  text: '#333333',          // Dark text
  textSecondary: '#666666', // Secondary text
  success: '#4CAF50',       // Green for confirmed
  completed: '#8BC34A',     // Light green for completed
  cancelled: '#F44336',     // Red for cancelled
  border: '#E0E0E0',        // Light border
  placeholder: '#999999',   // Placeholder text
};

interface Reservation {
  id: string;
  restaurantId: string;
  restaurantName: string;
  restaurantImage: string;
  restaurantLocation: string;
  customerName: string;
  date: string;
  time: string;
  partySize: number;
  specialRequests?: string;
  status: 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
  userId: string;
}

const partySizes = [1, 2, 3, 4, 5, 6, 7, 8];

interface Restaurant {
  id: string;
  name: string;
  image: string;
  location: string;
}

const ReservationsScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'history'>('upcoming');
  const [showReservationModal, setShowReservationModal] = useState(false);
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [time, setTime] = useState(new Date());
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [partySize, setPartySize] = useState(2);
  const [specialRequests, setSpecialRequests] = useState('');
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'completed' | 'cancelled'>('all');
  const [userName, setUserName] = useState('');
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [userId, setUserId] = useState('');
  const router = useRouter();

  // SmartDine restaurant details
  const smartDineRestaurant = {
    id: 'smartdine_restaurant_001',
    name: 'SmartDine',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60',
    location: '123 Main Street, City Center'
  };

  // Load user data and reservations
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUserId(user.uid);
        // Set SmartDine as the default restaurant
        setRestaurant(smartDineRestaurant);

        // Fetch user details
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          setUserName(userDoc.data().name || '');
        }

        // Load reservations from cache
        try {
          setLoading(true);
          await new Promise(resolve => setTimeout(resolve, 800));
          
          const savedReservations = await AsyncStorage.getItem('reservations');
          if (savedReservations) {
            const parsedReservations = JSON.parse(savedReservations);
            setReservations(parsedReservations);
          } else {
            setReservations([]);
          }
        } catch (error) {
          console.error('Failed to load reservations', error);
          setReservations([]);
        } finally {
          setLoading(false);
        }
      } else {
        router.replace('/auth');
      }
    });

    return unsubscribe;
  }, []);

  // Helper functions
  const addDays = (date: Date, days: number): Date => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  };

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  // Save reservations to cache
  useEffect(() => {
    const saveReservations = async () => {
      try {
        await AsyncStorage.setItem('reservations', JSON.stringify(reservations));
      } catch (error) {
        console.error('Failed to save reservations', error);
      }
    };

    if (reservations.length > 0) {
      saveReservations();
    }
  }, [reservations]);

  const handleCreateReservation = async () => {
    if (!restaurant) {
      Alert.alert('Error', 'No restaurant selected');
      return;
    }

    const newReservation: Reservation = {
      id: Date.now().toString(),
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      restaurantImage: restaurant.image,
      restaurantLocation: restaurant.location,
      customerName: userName,
      date: formatDate(date),
      time: time.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }),
      partySize,
      specialRequests: specialRequests || undefined,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
      userId: userId
    };

    try {
      // Save to Firestore
      const docRef = await addDoc(collection(db, 'reservations'), newReservation);
      console.log('Reservation saved to database with ID: ', docRef.id);

      // Update local state
      const updatedReservations = [newReservation, ...reservations];
      setReservations(updatedReservations);
      setShowReservationModal(false);
      resetForm();
      
      Alert.alert('Reservation Confirmed!', `Your table at ${restaurant.name} has been reserved for ${newReservation.date} at ${newReservation.time}.`);
    } catch (error) {
      console.error('Error saving reservation: ', error);
      Alert.alert('Error', 'Failed to save reservation. Please try again.');
    }
  };

  const handleCancelReservation = async (id: string) => {
    Alert.alert(
      'Cancel Reservation',
      'Are you sure you want to cancel this reservation?',
      [
        {
          text: 'No',
          style: 'cancel'
        },
        {
          text: 'Yes',
          onPress: async () => {
            try {
              // In a real app, you would update the Firestore document here
              // For now, we'll just update the local state
              const updatedReservations = reservations.map(res => 
                res.id === id ? { ...res, status: 'cancelled' } : res
              );
              setReservations(updatedReservations);
              Alert.alert('Reservation Cancelled', 'Your reservation has been successfully cancelled.');
            } catch (error) {
              console.error('Error cancelling reservation: ', error);
              Alert.alert('Error', 'Failed to cancel reservation. Please try again.');
            }
          }
        }
      ]
    );
  };

  const resetForm = () => {
    setDate(new Date());
    setTime(new Date());
    setPartySize(2);
    setSpecialRequests('');
  };

  const upcomingReservations = reservations
    .filter(r => r.status === 'confirmed')
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const historyReservations = reservations
    .filter(r => r.status !== 'confirmed')
    .filter(r => historyFilter === 'all' || r.status === historyFilter)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const renderReservationItem = ({ item }: { item: Reservation }) => {
    const reservationDate = new Date(item.createdAt);
    
    return (
      <View style={styles.reservationCard}>
        <View style={styles.reservationHeader}>
          <View style={styles.restaurantInfoContainer}>
            <Image source={{ uri: item.restaurantImage }} style={styles.reservationRestaurantImage} />
            <View style={styles.reservationInfo}>
              <Text style={styles.reservationTitle}>{item.restaurantName}</Text>
              <Text style={styles.reservationSubtitle}>{item.restaurantLocation}</Text>
              <Text style={styles.reservationDate}>
                Booked on {reservationDate.toLocaleDateString()}
              </Text>
            </View>
          </View>
          {item.status === 'confirmed' && (
            <TouchableOpacity 
              style={styles.cancelButton}
              onPress={() => handleCancelReservation(item.id)}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
        
        <View style={styles.reservationDetails}>
          <View style={styles.detailRow}>
            <MaterialIcons name="person" size={16} color={COLORS.textSecondary} />
            <Text style={styles.detailText}>{item.customerName}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <MaterialIcons name="calendar-today" size={16} color={COLORS.textSecondary} />
            <Text style={styles.detailText}>{item.date} at {item.time}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Ionicons name="people" size={16} color={COLORS.textSecondary} />
            <Text style={styles.detailText}>{item.partySize} {item.partySize === 1 ? 'person' : 'people'}</Text>
          </View>
          
          {item.specialRequests && (
            <View style={styles.detailRow}>
              <MaterialIcons name="edit-note" size={16} color={COLORS.textSecondary} />
              <Text style={styles.detailText} numberOfLines={2}>{item.specialRequests}</Text>
            </View>
          )}
        </View>
        
        <View style={[
          styles.statusBadge,
          item.status === 'confirmed' && styles.confirmedStatus,
          item.status === 'completed' && styles.completedStatus,
          item.status === 'cancelled' && styles.cancelledStatus,
        ]}>
          <Text style={styles.statusText}>
            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
          </Text>
        </View>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <MaterialIcons 
        name="restaurant" 
        size={48} 
        color={COLORS.primaryLight} 
        style={styles.emptyIcon}
      />
      <Text style={styles.emptyText}>
        {activeTab === 'upcoming' 
          ? 'No upcoming reservations' 
          : 'No reservation history'}
      </Text>
      {activeTab === 'upcoming' && (
        <TouchableOpacity 
          style={styles.emptyActionButton}
          onPress={() => setShowReservationModal(true)}
          activeOpacity={0.7}
        >
          <Text style={styles.emptyActionButtonText}>Make a Reservation</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerContainer}>
        <TouchableOpacity 
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Reservations</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'upcoming' && styles.activeTab]}
          onPress={() => setActiveTab('upcoming')}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, activeTab === 'upcoming' && styles.activeTabText]}>
            Upcoming
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'history' && styles.activeTab]}
          onPress={() => setActiveTab('history')}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>
            History
          </Text>
        </TouchableOpacity>
      </View>

      {/* History Filter */}
      {activeTab === 'history' && (
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[
              styles.filterButton,
              historyFilter === 'all' && styles.activeFilterButton
            ]}
            onPress={() => setHistoryFilter('all')}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.filterText,
              historyFilter === 'all' && styles.activeFilterText
            ]}>
              All
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              historyFilter === 'completed' && styles.activeFilterButton
            ]}
            onPress={() => setHistoryFilter('completed')}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.filterText,
              historyFilter === 'completed' && styles.activeFilterText
            ]}>
              Completed
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              historyFilter === 'cancelled' && styles.activeFilterButton
            ]}
            onPress={() => setHistoryFilter('cancelled')}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.filterText,
              historyFilter === 'cancelled' && styles.activeFilterText
            ]}>
              Cancelled
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Reservation List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading your reservations...</Text>
        </View>
      ) : (
        <FlatList
          data={activeTab === 'upcoming' ? upcomingReservations : historyReservations}
          renderItem={renderReservationItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={renderEmptyState}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* New Reservation Button */}
      {activeTab === 'upcoming' && !loading && (
        <TouchableOpacity 
          style={styles.newReservationButton}
          onPress={() => setShowReservationModal(true)}
          activeOpacity={0.8}
        >
          <MaterialIcons name="add" size={24} color="#FFF" />
          <Text style={styles.newReservationButtonText}>New Reservation</Text>
        </TouchableOpacity>
      )}

      {/* New Reservation Modal */}
      <Modal
        visible={showReservationModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowReservationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <ScrollView 
              contentContainerStyle={styles.modalContent}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>New Reservation</Text>
                <TouchableOpacity 
                  onPress={() => setShowReservationModal(false)}
                  activeOpacity={0.7}
                >
                  <MaterialIcons name="close" size={24} color={COLORS.text} />
                </TouchableOpacity>
              </View>

              {restaurant && (
                <>
                  {/* Restaurant Info */}
                  <View style={styles.restaurantHeader}>
                    <Image source={{ uri: restaurant.image }} style={styles.restaurantModalImage} />
                    <View style={styles.restaurantHeaderInfo}>
                      <Text style={styles.restaurantModalName}>{restaurant.name}</Text>
                      <Text style={styles.restaurantModalLocation}>
                        <MaterialIcons name="location-on" size={14} color={COLORS.textSecondary} /> 
                        {restaurant.location}
                      </Text>
                    </View>
                  </View>

                  {/* Customer Name */}
                  <Text style={styles.sectionHeader}>Reservation For</Text>
                  <View style={styles.inputField}>
                    <Text style={styles.detailText}>{userName}</Text>
                  </View>

                  {/* Date and Time Selection */}
                  <Text style={styles.sectionHeader}>Date and Time</Text>
                  <View style={styles.datetimeContainer}>
                    <TouchableOpacity 
                      style={styles.datetimeButton}
                      onPress={() => setShowDatePicker(true)}
                      activeOpacity={0.7}
                    >
                      <MaterialIcons name="calendar-today" size={20} color={COLORS.primary} />
                      <Text style={styles.datetimeText}>
                        {date.toLocaleDateString('en-US', { 
                          weekday: 'short', 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={styles.datetimeButton}
                      onPress={() => setShowTimePicker(true)}
                      activeOpacity={0.7}
                    >
                      <MaterialIcons name="access-time" size={20} color={COLORS.primary} />
                      <Text style={styles.datetimeText}>
                        {time.toLocaleTimeString('en-US', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Party Size */}
                  <Text style={styles.sectionHeader}>Party Size</Text>
                  <View style={styles.partySizeContainer}>
                    {partySizes.map(size => (
                      <TouchableOpacity
                        key={size}
                        style={[
                          styles.partySizeButton,
                          partySize === size && styles.selectedPartySizeButton
                        ]}
                        onPress={() => setPartySize(size)}
                        activeOpacity={0.7}
                      >
                        <Text style={[
                          styles.partySizeText,
                          partySize === size && styles.selectedPartySizeText
                        ]}>
                          {size}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Special Requests */}
                  <Text style={styles.sectionHeader}>Special Requests (Optional)</Text>
                  <TextInput
                    style={styles.specialRequestsInput}
                    placeholder="Any special requests? (e.g., birthday, allergies)"
                    placeholderTextColor={COLORS.placeholder}
                    multiline
                    numberOfLines={3}
                    value={specialRequests}
                    onChangeText={setSpecialRequests}
                  />

                  {/* Confirm Button */}
                  <TouchableOpacity 
                    style={styles.confirmButton}
                    onPress={handleCreateReservation}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.confirmButtonText}>Confirm Reservation</Text>
                  </TouchableOpacity>
                </>
              )}
            </ScrollView>
          </View>
        </View>

        {/* Date Picker */}
        {showDatePicker && (
          <DateTimePicker
            value={date}
            mode="date"
            display="default"
            minimumDate={new Date()}
            onChange={(event, selectedDate) => {
              setShowDatePicker(false);
              if (selectedDate) {
                setDate(selectedDate);
              }
            }}
            themeVariant="light"
          />
        )}

        {/* Time Picker */}
        {showTimePicker && (
          <DateTimePicker
            value={time}
            mode="time"
            display="default"
            onChange={(event, selectedTime) => {
              setShowTimePicker(false);
              if (selectedTime) {
                setTime(selectedTime);
              }
            }}
            themeVariant="light"
          />
        )}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  headerRight: {
    width: 32,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    flex: 1,
    paddingBottom: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  activeTabText: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
  },
  filterButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginRight: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeFilterButton: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  activeFilterText: {
    color: '#FFF',
  },
  listContainer: {
    padding: 16,
    paddingBottom: 80,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    color: COLORS.textSecondary,
  },
  reservationCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  reservationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  restaurantInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  reservationInfo: {
    flex: 1,
  },
  reservationRestaurantImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  reservationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  reservationSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  reservationDate: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontStyle: 'italic',
  },
  reservationDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailText: {
    marginLeft: 8,
    color: COLORS.text,
    fontSize: 14,
    flex: 1,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  confirmedStatus: {
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
  },
  completedStatus: {
    backgroundColor: 'rgba(139, 195, 74, 0.1)',
  },
  cancelledStatus: {
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  cancelButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
    borderWidth: 1,
    borderColor: COLORS.cancelled,
  },
  cancelButtonText: {
    color: COLORS.cancelled,
    fontSize: 12,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    marginBottom: 16,
  },
  emptyText: {
    marginTop: 8,
    color: COLORS.textSecondary,
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  emptyActionButton: {
    marginTop: 20,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyActionButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
    marginLeft: 8,
  },
  newReservationButton: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  newReservationButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  modalContent: {
    padding: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  restaurantHeader: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  restaurantModalImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 12,
  },
  restaurantHeaderInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  restaurantModalName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 4,
  },
  restaurantModalLocation: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 12,
  },
  inputField: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    color: COLORS.text,
  },
  datetimeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  datetimeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
    marginRight: 8,
  },
  datetimeText: {
    marginLeft: 8,
    color: COLORS.text,
  },
  partySizeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  partySizeButton: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  selectedPartySizeButton: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  partySizeText: {
    fontSize: 16,
    color: COLORS.text,
    fontWeight: '500',
  },
  selectedPartySizeText: {
    color: '#FFF',
  },
  specialRequestsInput: {
    minHeight: 100,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 24,
    textAlignVertical: 'top',
    color: COLORS.text,
  },
  confirmButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  confirmButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ReservationsScreen;