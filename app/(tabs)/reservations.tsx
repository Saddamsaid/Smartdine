import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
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

interface Restaurant {
  id: string;
  name: string;
  image: any;
  rating: number;
  location: string;
  cuisine: string;
}

interface Reservation {
  id: string;
  restaurantId: string;
  restaurantName: string;
  date: string;
  time: string;
  partySize: number;
  tablePreference?: string;
  specialRequests?: string;
  status: 'confirmed' | 'completed' | 'cancelled';
}

const restaurants: Restaurant[] = [
  { 
    id: '1', 
    name: 'Nyama Choma Paradise', 
    image: require('@/assets/images/restaurant1.jpeg'), 
    rating: 4.7,
    location: 'Nairobi CBD',
    cuisine: 'Kenyan BBQ'
  },
  { 
    id: '2', 
    name: 'Ugali Express', 
    image: require('@/assets/images/restaurant2.jpeg'), 
    rating: 4.3,
    location: 'Westlands',
    cuisine: 'Traditional Kenyan'
  },
  { 
    id: '3', 
    name: 'Savanna Grill', 
    image: require('@/assets/images/restaurant3.jpeg'), 
    rating: 4.9,
    location: 'Karen',
    cuisine: 'African Fusion'
  },
  { 
    id: '4', 
    name: 'Mama Oliech Restaurant', 
    image: require('@/assets/images/restaurant4.jpeg'), 
    rating: 4.5,
    location: 'Kilimani',
    cuisine: 'Lakeside Delicacies'
  },
];

const partySizes = [1, 2, 3, 4, 5, 6, 7, 8];
const tablePreferences = ['Outdoor', 'Window', 'Private', 'Bar', 'None'];

// Sample cached reservation history
const cachedReservations: Reservation[] = [
  {
    id: '1',
    restaurantId: '1',
    restaurantName: 'Nyama Choma Paradise',
    date: 'Jun 15',
    time: '7:30 PM',
    partySize: 4,
    tablePreference: 'Outdoor',
    status: 'completed'
  },
  {
    id: '2',
    restaurantId: '2',
    restaurantName: 'Ugali Express',
    date: 'May 20',
    time: '6:00 PM',
    partySize: 2,
    tablePreference: 'Window',
    status: 'completed'
  },
  {
    id: '3',
    restaurantId: '3',
    restaurantName: 'Savanna Grill',
    date: 'Apr 10',
    time: '8:00 PM',
    partySize: 6,
    status: 'completed'
  },
  {
    id: '4',
    restaurantId: '4',
    restaurantName: 'Mama Oliech Restaurant',
    date: 'Mar 5',
    time: '7:00 PM',
    partySize: 3,
    status: 'cancelled'
  }
];

const ReservationsScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'history'>('upcoming');
  const [showReservationModal, setShowReservationModal] = useState(false);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [time, setTime] = useState(new Date());
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [partySize, setPartySize] = useState(2);
  const [tablePreference, setTablePreference] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const router = useRouter();

  // Load reservations from cache on component mount
  useEffect(() => {
    const loadReservations = async () => {
      try {
        // Try to load from AsyncStorage
        const savedReservations = await AsyncStorage.getItem('reservations');
        if (savedReservations) {
          setReservations(JSON.parse(savedReservations));
        } else {
          // If no saved reservations, use the cached ones
          setReservations(cachedReservations);
          await AsyncStorage.setItem('reservations', JSON.stringify(cachedReservations));
        }
      } catch (error) {
        console.error('Failed to load reservations', error);
        // Fallback to cached reservations
        setReservations(cachedReservations);
      }
    };

    loadReservations();
  }, []);

  // Save reservations to cache whenever they change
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
    if (!selectedRestaurant) {
      Alert.alert('Please select a restaurant first');
      return;
    }

    const newReservation: Reservation = {
      id: Date.now().toString(),
      restaurantId: selectedRestaurant.id,
      restaurantName: selectedRestaurant.name,
      date: date.toLocaleDateString('en-US', { 
        weekday: 'short', 
        month: 'short', 
        day: 'numeric' 
      }),
      time: time.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }),
      partySize,
      tablePreference: tablePreference || undefined,
      specialRequests: specialRequests || undefined,
      status: 'confirmed'
    };

    const updatedReservations = [newReservation, ...reservations];
    setReservations(updatedReservations);
    setShowReservationModal(false);
    resetForm();
    Alert.alert('Success', 'Your reservation has been confirmed!');
  };

  const handleCancelReservation = (id: string) => {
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
          onPress: () => {
            const updatedReservations = reservations.map(res => 
              res.id === id ? { ...res, status: 'cancelled' } : res
            );
            setReservations(updatedReservations);
          }
        }
      ]
    );
  };

  const resetForm = () => {
    setSelectedRestaurant(null);
    setDate(new Date());
    setTime(new Date());
    setPartySize(2);
    setTablePreference('');
    setSpecialRequests('');
  };

  const upcomingReservations = reservations.filter(r => r.status === 'confirmed');
  const historyReservations = reservations.filter(r => r.status !== 'confirmed');

  const renderRestaurantItem = ({ item }: { item: Restaurant }) => (
    <TouchableOpacity 
      style={[
        styles.restaurantItem,
        selectedRestaurant?.id === item.id && styles.selectedRestaurant
      ]}
      onPress={() => setSelectedRestaurant(item)}
    >
      <Image source={item.image} style={styles.restaurantImage} />
      <View style={styles.restaurantInfo}>
        <Text style={styles.restaurantName}>{item.name}</Text>
        <Text style={styles.restaurantLocation}>
          <MaterialIcons name="location-on" size={14} color="#666" /> {item.location}
        </Text>
        <Text style={styles.restaurantCuisine}>{item.cuisine}</Text>
        <View style={styles.ratingContainer}>
          <MaterialIcons name="star" size={16} color="#FFD700" />
          <Text style={styles.ratingText}>{item.rating}</Text>
        </View>
      </View>
      {selectedRestaurant?.id === item.id && (
        <MaterialIcons name="check-circle" size={24} color="#4CAF50" style={styles.checkIcon} />
      )}
    </TouchableOpacity>
  );

  const renderReservationItem = ({ item }: { item: Reservation }) => {
    const restaurant = restaurants.find(r => r.id === item.restaurantId);
    
    return (
      <View style={styles.reservationCard}>
        <View style={styles.reservationHeader}>
          <View style={styles.restaurantInfoContainer}>
            {restaurant?.image && (
              <Image source={restaurant.image} style={styles.reservationRestaurantImage} />
            )}
            <View>
              <Text style={styles.reservationTitle}>{item.restaurantName}</Text>
              <Text style={styles.reservationSubtitle}>{restaurant?.location}</Text>
            </View>
          </View>
          {item.status === 'confirmed' && (
            <TouchableOpacity 
              style={styles.cancelButton}
              onPress={() => handleCancelReservation(item.id)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
        
        <View style={styles.reservationDetails}>
          <View style={styles.detailRow}>
            <MaterialIcons name="calendar-today" size={18} color="#666" />
            <Text style={styles.detailText}>{item.date} at {item.time}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Ionicons name="people" size={18} color="#666" />
            <Text style={styles.detailText}>{item.partySize} people</Text>
          </View>
          
          {item.tablePreference && (
            <View style={styles.detailRow}>
              <MaterialIcons name="table-restaurant" size={18} color="#666" />
              <Text style={styles.detailText}>{item.tablePreference} seating</Text>
            </View>
          )}
          
          {item.specialRequests && (
            <View style={styles.detailRow}>
              <MaterialIcons name="edit-note" size={18} color="#666" />
              <Text style={styles.detailText}>{item.specialRequests}</Text>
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

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Reservations</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'upcoming' && styles.activeTab]}
          onPress={() => setActiveTab('upcoming')}
        >
          <Text style={[styles.tabText, activeTab === 'upcoming' && styles.activeTabText]}>
            Upcoming
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'history' && styles.activeTab]}
          onPress={() => setActiveTab('history')}
        >
          <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>
            History
          </Text>
        </TouchableOpacity>
      </View>

      {/* Reservation List */}
      <FlatList
        data={activeTab === 'upcoming' ? upcomingReservations : historyReservations}
        renderItem={renderReservationItem}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialIcons name="restaurant" size={48} color="#DDD" />
            <Text style={styles.emptyText}>
              {activeTab === 'upcoming' 
                ? 'No upcoming reservations' 
                : 'No reservation history'}
            </Text>
            {activeTab === 'upcoming' && (
              <TouchableOpacity 
                style={styles.emptyActionButton}
                onPress={() => setShowReservationModal(true)}
              >
                <Text style={styles.emptyActionButtonText}>New Reservation</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />

      {/* New Reservation Button */}
      {activeTab === 'upcoming' && upcomingReservations.length > 0 && (
        <TouchableOpacity 
          style={styles.newReservationButton}
          onPress={() => setShowReservationModal(true)}
        >
          <Text style={styles.newReservationButtonText}>+ New Reservation</Text>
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
            <ScrollView contentContainerStyle={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>New Reservation</Text>
                <TouchableOpacity onPress={() => setShowReservationModal(false)}>
                  <MaterialIcons name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              {/* Restaurant Selection */}
              <Text style={styles.sectionHeader}>Select Restaurant</Text>
              <FlatList
                data={restaurants}
                renderItem={renderRestaurantItem}
                keyExtractor={item => item.id}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.restaurantList}
              />

              {selectedRestaurant && (
                <>
                  {/* Date and Time Selection */}
                  <Text style={styles.sectionHeader}>Date and Time</Text>
                  <View style={styles.datetimeContainer}>
                    <TouchableOpacity 
                      style={styles.datetimeButton}
                      onPress={() => setShowDatePicker(true)}
                    >
                      <MaterialIcons name="calendar-today" size={20} color="#FF6B6B" />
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
                    >
                      <MaterialIcons name="access-time" size={20} color="#FF6B6B" />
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

                  {/* Table Preference */}
                  <Text style={styles.sectionHeader}>Table Preference (Optional)</Text>
                  <View style={styles.preferenceContainer}>
                    {tablePreferences.map(pref => (
                      <TouchableOpacity
                        key={pref}
                        style={[
                          styles.preferenceButton,
                          tablePreference === pref && styles.selectedPreferenceButton
                        ]}
                        onPress={() => setTablePreference(pref)}
                      >
                        <Text style={[
                          styles.preferenceText,
                          tablePreference === pref && styles.selectedPreferenceText
                        ]}>
                          {pref}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Special Requests */}
                  <Text style={styles.sectionHeader}>Special Requests (Optional)</Text>
                  <TextInput
                    style={styles.specialRequestsInput}
                    placeholder="Any special requests?"
                    placeholderTextColor="#999"
                    multiline
                    numberOfLines={3}
                    value={specialRequests}
                    onChangeText={setSpecialRequests}
                  />
                </>
              )}

              {/* Confirm Button */}
              <TouchableOpacity 
                style={[
                  styles.confirmButton,
                  !selectedRestaurant && styles.disabledButton
                ]}
                onPress={handleCreateReservation}
                disabled={!selectedRestaurant}
              >
                <Text style={styles.confirmButtonText}>Find a Table</Text>
              </TouchableOpacity>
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
          />
        )}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF5F5',
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  tab: {
    flex: 1,
    paddingBottom: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#FF6B6B',
  },
  tabText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#FF6B6B',
    fontWeight: '600',
  },
  listContainer: {
    padding: 16,
    paddingBottom: 80,
  },
  reservationCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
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
  },
  reservationRestaurantImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
  },
  reservationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  reservationSubtitle: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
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
    color: '#666',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  confirmedStatus: {
    backgroundColor: '#E3F2FD',
  },
  completedStatus: {
    backgroundColor: '#E8F5E9',
  },
  cancelledStatus: {
    backgroundColor: '#FFEBEE',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  cancelButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#FFEBEE',
    borderWidth: 1,
    borderColor: '#FF6B6B',
  },
  cancelButtonText: {
    color: '#FF6B6B',
    fontSize: 12,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    marginTop: 16,
    color: '#999',
    fontSize: 16,
    textAlign: 'center',
  },
  emptyActionButton: {
    marginTop: 20,
    backgroundColor: '#FF6B6B',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  emptyActionButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  newReservationButton: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: '#FF6B6B',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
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
    backgroundColor: '#FFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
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
    color: '#333',
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  restaurantList: {
    paddingBottom: 8,
  },
  restaurantItem: {
    width: 200,
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#EEE',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  selectedRestaurant: {
    borderColor: '#FF6B6B',
    backgroundColor: '#FFF5F5',
  },
  restaurantImage: {
    width: '100%',
    height: 100,
    borderRadius: 8,
    marginBottom: 8,
  },
  restaurantInfo: {
    flex: 1,
  },
  restaurantName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  restaurantLocation: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  restaurantCuisine: {
    fontSize: 12,
    color: '#FF6B6B',
    marginTop: 2,
    fontStyle: 'italic',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  ratingText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  checkIcon: {
    position: 'absolute',
    top: 8,
    right: 8,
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
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#EEE',
    borderRadius: 8,
    padding: 12,
    marginRight: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  datetimeText: {
    marginLeft: 8,
    color: '#333',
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
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#EEE',
    borderRadius: 8,
    marginRight: 8,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  selectedPartySizeButton: {
    backgroundColor: '#FF6B6B',
    borderColor: '#FF6B6B',
  },
  partySizeText: {
    fontSize: 16,
    color: '#333',
  },
  selectedPartySizeText: {
    color: '#FFF',
  },
  preferenceContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  preferenceButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#EEE',
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  selectedPreferenceButton: {
    backgroundColor: '#FF6B6B',
    borderColor: '#FF6B6B',
  },
  preferenceText: {
    fontSize: 14,
    color: '#333',
  },
  selectedPreferenceText: {
    color: '#FFF',
  },
  specialRequestsInput: {
    minHeight: 100,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#EEE',
    borderRadius: 8,
    padding: 12,
    marginBottom: 24,
    textAlignVertical: 'top',
  },
  confirmButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  disabledButton: {
    backgroundColor: '#CCC',
  },
  confirmButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ReservationsScreen;