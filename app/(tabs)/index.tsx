import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Carousel from 'react-native-reanimated-carousel';

const { width, height } = Dimensions.get('window');

interface CarouselItem {
  title: string;
  image: any;
  subtitle?: string;
  action?: string;
}

interface MenuItem {
  id: string;
  name: string;
  image: any;
  price: string;
  description: string;
}

interface PromotionItem {
  id: string;
  title: string;
  description: string;
  discount: string;
  terms: string;
}

const carouselItems: CarouselItem[] = [
  {
    title: 'Grilled Meat',
    image: require('@/assets/images/nyama-choma.jpeg'),
    subtitle: 'Tender grilled meat with special spices',
  },
  {
    title: 'Ugali Special',
    image: require('@/assets/images/ugali.jpeg'),
    subtitle: 'Traditional maize flour dish',
  },
  {
    title: 'Quick Reservations',
    image: require('@/assets/images/restaurant.jpeg'),
    subtitle: 'Book your table in seconds',
    action: 'Book Now'
  },
];

const featuredDishes: MenuItem[] = [
  { 
    id: '1', 
    name: 'Grilled Meat', 
    image: require('@/assets/images/nyama-choma.jpeg'), 
    price: 'KES 1,299',
    description: 'Premium quality grilled meat served with kachumbari and your choice of side'
  },
  { 
    id: '2', 
    name: 'Ugali', 
    image: require('@/assets/images/ugali.jpeg'), 
    price: 'KES 200',
    description: 'Traditional Kenyan staple made from maize flour, perfect with vegetables and stew'
  },
  { 
    id: '3', 
    name: 'Gifted Meat', 
    image: require('@/assets/images/gifted-meat.jpeg'), 
    price: 'KES 1,799',
    description: 'Special marinated meat slow-cooked to perfection'
  },
  { 
    id: '4', 
    name: 'Four Porridge', 
    image: require('@/assets/images/porridge.jpeg'), 
    price: 'KES 350',
    description: 'Nutritious porridge made from a blend of four grains'
  },
  { 
    id: '5', 
    name: 'Pilau', 
    image: require('@/assets/images/pilau.jpeg'), 
    price: 'KES 450',
    description: 'Fragrant rice dish cooked with spices and meat'
  },
  { 
    id: '6', 
    name: 'Sukuma Wiki', 
    image: require('@/assets/images/sukuma.jpeg'), 
    price: 'KES 150',
    description: 'Healthy collard greens sautéed with onions and tomatoes'
  },
];

const quickReservations: CarouselItem[] = [
  {
    title: 'Table for Two',
    image: require('@/assets/images/table-for-two.jpeg'),
    subtitle: 'Reserve a table for two at your favorite restaurant',
    action: 'Book Now'
  },
  {
    title: 'Family Dinner',
    image: require('@/assets/images/family-dinner.jpeg'),
    subtitle: 'Perfect for family gatherings (6-8 people)',
    action: 'Reserve'
  },
  {
    title: 'Business Lunch',
    image: require('@/assets/images/business-lunch.jpeg'),
    subtitle: 'Private space for business meetings',
    action: 'Reserve'
  },
];

const promotions: PromotionItem[] = [
  {
    id: '1',
    title: 'Weekend Special',
    description: 'Enjoy 20% off on all main courses this weekend',
    discount: '20% OFF',
    terms: 'Valid every Friday to Sunday. Not applicable with other offers.'
  },
  {
    id: '2',
    title: 'Happy Hour',
    description: '50% off drinks from 4-6pm weekdays',
    discount: '50% OFF',
    terms: 'Available Monday to Friday. Limited to selected drinks.'
  },
  {
    id: '3',
    title: 'Student Discount',
    description: '15% off for students with valid ID',
    discount: '15% OFF',
    terms: 'Must present valid student ID. Applicable to food only.'
  },
];

const tabItems = [
  { name: 'Home', icon: 'home' },
  { name: 'Reserved', icon: 'calendar-today' },
  { name: 'Menu', icon: 'restaurant-menu' },
  { name: 'Orders', icon: 'receipt' },
  { name: 'Profile', icon: 'person' },
];

const HomeScreen: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('Home');
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [selectedPromotion, setSelectedPromotion] = useState<PromotionItem | null>(null);
  const [showReservationModal, setShowReservationModal] = useState(false);
  const [reservationType, setReservationType] = useState('');
  const router = useRouter();

  const renderCarouselItem = ({ item }: { item: CarouselItem }) => (
    <View style={styles.carouselItem}>
      <Image source={item.image} style={styles.carouselImage} />
      <View style={styles.carouselTextContainer}>
        <Text style={styles.carouselTitle}>{item.title}</Text>
        {item.subtitle && <Text style={styles.carouselSubtitle}>{item.subtitle}</Text>}
        {item.action && (
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => {
              if (item.title.includes('Reservation')) {
                setReservationType(item.title);
                setShowReservationModal(true);
              }
            }}
          >
            <Text style={styles.actionButtonText}>{item.action}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderMenuItem = ({ item }: { item: MenuItem }) => (
    <TouchableOpacity 
      style={styles.menuItem}
      onPress={() => setSelectedItem(item)}
    >
      <Image source={item.image} style={styles.menuImage} />
      <View style={styles.menuTextContainer}>
        <Text style={styles.menuTitle}>{item.name}</Text>
        <Text style={styles.menuPrice}>{item.price}</Text>
      </View>
      <TouchableOpacity style={styles.addButton}>
        <Ionicons name="add" size={24} color="#FFF" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const renderPromotion = ({ item }: { item: PromotionItem }) => (
    <TouchableOpacity 
      style={styles.promotionCard}
      onPress={() => setSelectedPromotion(item)}
    >
      <View style={styles.promotionContent}>
        <Text style={styles.promotionTitle}>{item.title}</Text>
        <Text style={styles.promotionDescription}>{item.description}</Text>
        <TouchableOpacity style={styles.detailsButton}>
          <Text style={styles.detailsButtonText}>View Details</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.discountBadge}>
        <Text style={styles.discountText}>{item.discount}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerContainer}>
          <View>
            <Text style={styles.header}>SmartDine </Text>
            <Text style={styles.subHeader}>Welcome, User!</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/profile')}>
            <Image 
              source={require('@/assets/images/profile.png')} 
              style={styles.profileIcon}
            />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <MaterialIcons name="search" size={24} color="#666" style={styles.searchIcon} />
          <TextInput
            placeholder="Search for food, restaurants..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchBar}
            placeholderTextColor="#666"
          />
        </View>

        {/* Featured Dishes Carousel */}
        <Text style={styles.sectionTitle}>Today's Specials</Text>
        <Carousel
          width={width * 0.9}
          height={220}
          data={carouselItems}
          renderItem={renderCarouselItem}
          autoPlay={true}
          loop={true}
          style={{ alignSelf: 'center', marginBottom: 20 }}
        />

        {/* Quick Reservations */}
        <Text style={styles.sectionTitle}>Quick Reservations</Text>
        <Carousel
          width={width * 0.9}
          height={180}
          data={quickReservations}
          renderItem={renderCarouselItem}
          style={{ alignSelf: 'center', marginBottom: 20 }}
        />

        {/* Featured Dishes Grid */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Popular Dishes</Text>
          <TouchableOpacity>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>
        <FlatList
          data={featuredDishes}
          renderItem={renderMenuItem}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.menuList}
        />

        {/* Promotions */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Special Offers</Text>
          <TouchableOpacity>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>
        <FlatList
          data={promotions}
          renderItem={renderPromotion}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.promotionList}
        />

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.tabBar}>
        {tabItems.map((tab) => (
          <TouchableOpacity 
            key={tab.name}
            style={[styles.tabItem, activeTab === tab.name && styles.activeTab]}
            onPress={() => setActiveTab(tab.name)}
          >
            <MaterialIcons 
              name={tab.icon as any} 
              size={24} 
              color={activeTab === tab.name ? '#FF6B6B' : '#666'} 
            />
            <Text style={[
              styles.tabText, 
              activeTab === tab.name && styles.activeTabText
            ]}>
              {tab.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Food Item Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={!!selectedItem}
        onRequestClose={() => setSelectedItem(null)}
      >
        <View style={styles.fullScreenModalContainer}>
          <View style={styles.fullScreenModalContent}>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setSelectedItem(null)}
            >
              <Ionicons name="close" size={30} color="#666" />
            </TouchableOpacity>
            
            {selectedItem && (
              <>
                <Image 
                  source={selectedItem.image} 
                  style={styles.modalFoodImage}
                />
                <Text style={styles.modalFoodTitle}>{selectedItem.name}</Text>
                <Text style={styles.modalFoodPrice}>{selectedItem.price}</Text>
                <Text style={styles.modalFoodDescription}>{selectedItem.description}</Text>
                
                <View style={styles.quantitySelector}>
                  <TouchableOpacity style={styles.quantityButton}>
                    <Ionicons name="remove" size={20} color="#FF6B6B" />
                  </TouchableOpacity>
                  <Text style={styles.quantityText}>1</Text>
                  <TouchableOpacity style={styles.quantityButton}>
                    <Ionicons name="add" size={20} color="#FF6B6B" />
                  </TouchableOpacity>
                </View>
                
                <TouchableOpacity style={styles.addToCartButton}>
                  <Text style={styles.addToCartButtonText}>Add to Cart</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Promotion Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={!!selectedPromotion}
        onRequestClose={() => setSelectedPromotion(null)}
      >
        <Pressable 
          style={styles.partialModalBackdrop}
          onPress={() => setSelectedPromotion(null)}
        >
          <View style={styles.partialModalContainer}>
            <View style={styles.partialModalContent}>
              {selectedPromotion && (
                <>
                  <View style={styles.promotionModalHeader}>
                    <View style={[styles.discountBadge, styles.modalDiscountBadge]}>
                      <Text style={styles.discountText}>{selectedPromotion.discount}</Text>
                    </View>
                    <Text style={styles.promotionModalTitle}>{selectedPromotion.title}</Text>
                  </View>
                  
                  <Text style={styles.promotionModalDescription}>
                    {selectedPromotion.description}
                  </Text>
                  
                  <Text style={styles.termsTitle}>Terms & Conditions:</Text>
                  <Text style={styles.termsText}>{selectedPromotion.terms}</Text>
                  
                  <TouchableOpacity 
                    style={styles.usePromoButton}
                    onPress={() => setSelectedPromotion(null)}
                  >
                    <Text style={styles.usePromoButtonText}>Use This Promotion</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* Reservation Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showReservationModal}
        onRequestClose={() => setShowReservationModal(false)}
      >
        <View style={styles.fullScreenModalContainer}>
          <View style={styles.fullScreenModalContent}>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setShowReservationModal(false)}
            >
              <Ionicons name="close" size={30} color="#666" />
            </TouchableOpacity>
            
            <Text style={styles.reservationModalTitle}>Book a {reservationType}</Text>
            
            <View style={styles.reservationForm}>
              <Text style={styles.formLabel}>Date</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Select date"
                placeholderTextColor="#999"
              />
              
              <Text style={styles.formLabel}>Time</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Select time"
                placeholderTextColor="#999"
              />
              
              <Text style={styles.formLabel}>Number of People</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter number"
                placeholderTextColor="#999"
                keyboardType="number-pad"
              />
              
              <Text style={styles.formLabel}>Special Requests</Text>
              <TextInput
                style={[styles.formInput, styles.multilineInput]}
                placeholder="Any special requirements?"
                placeholderTextColor="#999"
                multiline
              />
              
              <TouchableOpacity 
                style={styles.confirmReservationButton}
                onPress={() => setShowReservationModal(false)}
              >
                <Text style={styles.confirmReservationButtonText}>Confirm Reservation</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 90,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  header: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
  },
  subHeader: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  profileIcon: {
    width: 45,
    height: 45,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#FF6B6B',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 25,
    paddingHorizontal: 15,
    marginBottom: 20,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchBar: {
    flex: 1,
    paddingVertical: 12,
    color: '#333',
    fontSize: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  seeAll: {
    color: '#FF6B6B',
    fontSize: 14,
  },
  carouselItem: {
    borderRadius: 15,
    overflow: 'hidden',
    position: 'relative',
    elevation: 3,
    backgroundColor: '#FFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  carouselImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  carouselTextContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 15,
  },
  carouselTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  carouselSubtitle: {
    color: '#EEE',
    fontSize: 14,
    marginBottom: 10,
  },
  actionButton: {
    backgroundColor: '#FF6B6B',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  actionButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  menuList: {
    paddingBottom: 10,
  },
  menuItem: {
    width: 160,
    backgroundColor: '#FFF',
    borderRadius: 15,
    marginRight: 15,
    paddingBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  menuImage: {
    width: '100%',
    height: 120,
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    resizeMode: 'cover',
  },
  menuTextContainer: {
    padding: 10,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  menuPrice: {
    fontSize: 14,
    color: '#FF6B6B',
    fontWeight: 'bold',
  },
  addButton: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: '#FF6B6B',
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  promotionList: {
    paddingBottom: 10,
  },
  promotionCard: {
    width: 250,
    backgroundColor: '#FFF',
    borderRadius: 15,
    marginRight: 15,
    padding: 15,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  promotionContent: {
    flex: 1,
  },
  promotionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  promotionDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  detailsButton: {
    alignSelf: 'flex-start',
  },
  detailsButtonText: {
    color: '#FF6B6B',
    fontWeight: 'bold',
    fontSize: 14,
  },
  discountBadge: {
    backgroundColor: '#FFE8E8',
    padding: 8,
    borderRadius: 12,
    height: 40,
    width: 70,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  discountText: {
    color: '#FF6B6B',
    fontWeight: 'bold',
    fontSize: 14,
  },
  tabBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#EEE',
    paddingVertical: 10,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  tabItem: {
    alignItems: 'center',
    padding: 5,
  },
  activeTab: {
    // Highlight for active tab
  },
  tabText: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  activeTabText: {
    color: '#FF6B6B',
    fontWeight: 'bold',
  },
  bottomSpacer: {
    height: 20,
  },
  // Modal Styles
  fullScreenModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenModalContent: {
    backgroundColor: '#FFF',
    width: '90%',
    borderRadius: 20,
    padding: 20,
    maxHeight: '90%',
  },
  partialModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  partialModalContainer: {
    width: '90%',
    maxWidth: 400,
  },
  partialModalContent: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
  },
  closeButton: {
    alignSelf: 'flex-end',
    marginBottom: 10,
  },
  modalFoodImage: {
    width: '100%',
    height: 200,
    borderRadius: 15,
    marginBottom: 15,
  },
  modalFoodTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  modalFoodPrice: {
    fontSize: 20,
    color: '#FF6B6B',
    fontWeight: 'bold',
    marginBottom: 15,
  },
  modalFoodDescription: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
    lineHeight: 24,
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 20,
    width: 120,
    alignSelf: 'center',
  },
  quantityButton: {
    borderWidth: 1,
    borderColor: '#FF6B6B',
    borderRadius: 20,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  addToCartButton: {
    backgroundColor: '#FF6B6B',
    padding: 15,
    borderRadius: 25,
    alignItems: 'center',
    marginTop: 10,
  },
  addToCartButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  // Promotion Modal Styles
  promotionModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  modalDiscountBadge: {
    marginRight: 10,
    marginLeft: 0,
  },
  promotionModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  promotionModalDescription: {
    fontSize: 16,
    color: '#666',
    marginBottom: 15,
    lineHeight: 24,
  },
  termsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 10,
    marginBottom: 5,
  },
  termsText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    lineHeight: 20,
  },
  usePromoButton: {
    backgroundColor: '#FF6B6B',
    padding: 15,
    borderRadius: 25,
    alignItems: 'center',
    marginTop: 10,
  },
  usePromoButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  // Reservation Modal Styles
  reservationModalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  reservationForm: {
    width: '100%',
  },
  formLabel: {
    fontSize: 16,
    color: '#333',
    marginBottom: 8,
    fontWeight: '600',
  },
  formInput: {
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    fontSize: 16,
  },
  multilineInput: {
    height: 100,
    textAlignVertical: 'top',
  },
  confirmReservationButton: {
    backgroundColor: '#FF6B6B',
    padding: 15,
    borderRadius: 25,
    alignItems: 'center',
    marginTop: 20,
  },
  confirmReservationButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default HomeScreen;