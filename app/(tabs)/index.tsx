import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native';
import { GestureHandlerRootView, PanGestureHandler, State } from 'react-native-gesture-handler';
import Carousel from 'react-native-reanimated-carousel';

// Earthy Color Palette
const COLORS = {
  primary: '#854d27',    // Dark brown
  secondary: '#dd7230',  // Rust orange
  accent: '#f4c95d',     // Golden yellow
  light: '#e7e393',      // Pale yellow
  dark: '#04030f',       // Almost black
  white: '#FFFFFF',
};

const { width, height } = Dimensions.get('window');

interface CarouselItem {
  title: string;
  image: any;
  subtitle?: string;
  action?: string;
  screen?: string;
}

interface MenuItem {
  id: string;
  name: string;
  image: any;
  price: string;
  description: string;
  category: string;
}

interface PromotionItem {
  id: string;
  title: string;
  description: string;
  discount: string;
  terms: string;
  image?: any;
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
    action: 'Book Now',
    screen: 'reservations'
  },
];

const featuredDishes: MenuItem[] = [
  { 
    id: '1', 
    name: 'Grilled Meat', 
    image: require('@/assets/images/nyama-choma.jpeg'), 
    price: 'KES 1,299',
    description: 'Premium quality grilled meat served with kachumbari and your choice of side',
    category: 'meat'
  },
  { 
    id: '2', 
    name: 'Ugali', 
    image: require('@/assets/images/ugali.jpeg'), 
    price: 'KES 200',
    description: 'Traditional Kenyan staple made from maize flour, perfect with vegetables and stew',
    category: 'staple'
  },
  { 
    id: '3', 
    name: 'Gifted Meat', 
    image: require('@/assets/images/gifted-meat.jpeg'), 
    price: 'KES 1,799',
    description: 'Special marinated meat slow-cooked to perfection',
    category: 'meat'
  },
  { 
    id: '4', 
    name: 'Four Porridge', 
    image: require('@/assets/images/porridge.jpeg'), 
    price: 'KES 350',
    description: 'Nutritious porridge made from a blend of four grains',
    category: 'breakfast'
  },
  { 
    id: '5', 
    name: 'Pilau', 
    image: require('@/assets/images/pilau.jpeg'), 
    price: 'KES 450',
    description: 'Fragrant rice dish cooked with spices and meat',
    category: 'rice'
  },
  { 
    id: '6', 
    name: 'Sukuma Wiki', 
    image: require('@/assets/images/sukuma.jpeg'), 
    price: 'KES 150',
    description: 'Healthy collard greens sautéed with onions and tomatoes',
    category: 'vegetable'
  },
];

const quickReservations: CarouselItem[] = [
  {
    title: 'Table for Two',
    image: require('@/assets/images/table-for-two.jpeg'),
    subtitle: 'Reserve a table for two at your favorite restaurant',
    action: 'Book Now',
    screen: 'reservations'
  },
  {
    title: 'Family Dinner',
    image: require('@/assets/images/family-dinner.jpeg'),
    subtitle: 'Perfect for family gatherings (6-8 people)',
    action: 'Reserve',
    screen: 'reservations'
  },
  {
    title: 'Business Lunch',
    image: require('@/assets/images/business-lunch.jpeg'),
    subtitle: 'Private space for business meetings',
    action: 'Reserve',
    screen: 'reservations'
  },
];

const menuOptions: CarouselItem[] = [
  {
    title: 'Full Menu',
    image: require('@/assets/images/full-menu.jpeg'),
    subtitle: 'Explore our complete menu offerings',
    action: 'View Menu',
    screen: 'Menu'
  },
  {
    title: 'Specials',
    image: require('@/assets/images/specials.jpeg'),
    subtitle: 'Today\'s featured dishes and promotions',
    action: 'View',
    screen: 'Menu'
  },
  {
    title: 'Categories',
    image: require('@/assets/images/categories.jpeg'),
    subtitle: 'Browse by food categories',
    action: 'Explore',
    screen: 'Menu'
  },
];

const promotions: PromotionItem[] = [
  {
    id: '1',
    title: 'Weekend Special',
    description: 'Enjoy 20% off on all main courses this weekend',
    discount: '20% OFF',
    terms: 'Valid every Friday to Sunday. Not applicable with other offers.',
    image: require('@/assets/images/chicken.jpg')
  },
  {
    id: '2',
    title: 'Happy Hour',
    description: '50% off drinks from 4-6pm weekdays',
    discount: '50% OFF',
    terms: 'Available Monday to Friday. Limited to selected drinks.',
    image: require('@/assets/images/family-dinner.jpeg')
  },
  {
    id: '3',
    title: 'Student Discount',
    description: '15% off for students with valid ID',
    discount: '15% OFF',
    terms: 'Must present valid student ID. Applicable to food only.',
    image: require('@/assets/images/gifted-meat.jpeg')
  },
];

const searchActivities = [
  { name: 'Order Food', icon: 'restaurant', screen: 'Menu' },
  { name: 'Make Reservation', icon: 'calendar-today', screen: 'Reservations' },
  { name: 'View Orders', icon: 'receipt', screen: 'Orders' },
  { name: 'Special Offers', icon: 'local-offer', screen: 'Promotions' },
];

const tabItems = [
  { name: 'Home', icon: 'home', screen: 'Home' },
  { name: 'Reserved', icon: 'calendar-today', screen: 'Reservations' },
  { name: 'Menu', icon: 'restaurant-menu', screen: 'Menu' },
  { name: 'Orders', icon: 'receipt', screen: 'Orders' },
  { name: 'Profile', icon: 'person', screen: 'Profile' },
];

const HomeScreen: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('Home');
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [selectedPromotion, setSelectedPromotion] = useState<PromotionItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const router = useRouter();

  // Animation values for bottom sheet
  const translateY = useRef(new Animated.Value(height)).current;
  const [sheetVisible, setSheetVisible] = useState(false);

  const handleNavigation = (screen: string) => {
    router.push(`/${screen}`);
    setShowSearchResults(false);
    setSearchQuery('');
  };

  const handleSearch = (text: string) => {
    setSearchQuery(text);
    setShowSearchResults(text.length > 0);
  };

  const showBottomSheet = (content: 'food' | 'promotion', item: any) => {
    if (content === 'food') {
      setSelectedItem(item);
      setSelectedPromotion(null);
    } else {
      setSelectedPromotion(item);
      setSelectedItem(null);
    }
    setSheetVisible(true);
    Animated.timing(translateY, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const hideBottomSheet = () => {
    Animated.timing(translateY, {
      toValue: height,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setSheetVisible(false);
      setSelectedItem(null);
      setSelectedPromotion(null);
    });
  };

  const onGestureEvent = Animated.event(
    [{ nativeEvent: { translationY: translateY } }],
    { useNativeDriver: true }
  );

  const onHandlerStateChange = (event: any) => {
    if (event.nativeEvent.oldState === State.ACTIVE) {
      if (event.nativeEvent.translationY > 100) {
        hideBottomSheet();
      } else {
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      }
    }
  };

  const renderCarouselItem = ({ item }: { item: CarouselItem }) => (
    <View style={styles.carouselItem}>
      <Image source={item.image} style={styles.carouselImage} />
      <View style={styles.carouselTextContainer}>
        <Text style={styles.carouselTitle}>{item.title}</Text>
        {item.subtitle && <Text style={styles.carouselSubtitle}>{item.subtitle}</Text>}
        {item.action && (
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => item.screen && handleNavigation(item.screen)}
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
      onPress={() => showBottomSheet('food', item)}
    >
      <Image source={item.image} style={styles.menuImage} />
      <View style={styles.menuTextContainer}>
        <Text style={styles.menuTitle}>{item.name}</Text>
        <Text style={styles.menuPrice}>{item.price}</Text>
      </View>
      <TouchableOpacity 
        style={styles.addButton}
        onPress={() => showBottomSheet('food', item)}
      >
        <Ionicons name="add" size={24} color={COLORS.white} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const renderPromotion = ({ item }: { item: PromotionItem }) => (
    <TouchableOpacity 
      style={styles.promotionCard}
      onPress={() => showBottomSheet('promotion', item)}
    >
      {item.image && (
        <Image source={item.image} style={styles.promotionImage} />
      )}
      <View style={styles.promotionContent}>
        <View style={styles.discountBadge}>
          <Text style={styles.discountText}>{item.discount}</Text>
        </View>
        <Text style={styles.promotionTitle}>{item.title}</Text>
        <Text style={styles.promotionDescription}>{item.description}</Text>
        <TouchableOpacity 
          style={styles.detailsButton}
          onPress={() => showBottomSheet('promotion', item)}
        >
          <Text style={styles.detailsButtonText}>View Details</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const renderSearchResult = ({ item }: { item: typeof searchActivities[0] }) => (
    <TouchableOpacity
      style={styles.searchResultItem}
      onPress={() => handleNavigation(item.screen)}
    >
      <MaterialIcons name={item.icon as any} size={24} color={COLORS.primary} />
      <Text style={styles.searchResultText}>{item.name}</Text>
    </TouchableOpacity>
  );

  const increaseQuantity = () => setQuantity(prev => prev + 1);
  const decreaseQuantity = () => setQuantity(prev => (prev > 1 ? prev - 1 : 1));

  const renderBottomSheetContent = () => {
    if (selectedItem) {
      return (
        <>
          <Image 
            source={selectedItem.image} 
            style={styles.modalFoodImage}
          />
          <View style={styles.modalTextContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalFoodTitle}>{selectedItem.name}</Text>
              <TouchableOpacity 
                style={styles.closeButton}
                onPress={hideBottomSheet}
              >
                <Ionicons name="close" size={24} color={COLORS.dark} />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.modalFoodPrice}>{selectedItem.price}</Text>
            <Text style={styles.modalFoodDescription}>{selectedItem.description}</Text>
            
            <View style={styles.quantitySelector}>
              <TouchableOpacity 
                style={styles.quantityButton}
                onPress={decreaseQuantity}
              >
                <Ionicons name="remove" size={20} color={COLORS.secondary} />
              </TouchableOpacity>
              <Text style={styles.quantityText}>{quantity}</Text>
              <TouchableOpacity 
                style={styles.quantityButton}
                onPress={increaseQuantity}
              >
                <Ionicons name="add" size={20} color={COLORS.secondary} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.buttonGroup}>
              <TouchableOpacity 
                style={styles.addToCartButton}
                onPress={() => {
                  // Add to cart logic here
                  hideBottomSheet();
                }}
              >
                <Text style={styles.addToCartButtonText}>Add to Cart - {selectedItem.price}</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.seeMoreButton}
                onPress={() => {
                  hideBottomSheet();
                  handleNavigation('Menu');
                }}
              >
                <Text style={styles.seeMoreButtonText}>See More in Menu</Text>
                <MaterialIcons name="arrow-forward" size={20} color={COLORS.secondary} />
              </TouchableOpacity>
            </View>
          </View>
        </>
      );
    } else if (selectedPromotion) {
      return (
        <>
          {selectedPromotion.image && (
            <Image 
              source={selectedPromotion.image} 
              style={styles.modalPromotionImage}
            />
          )}
          <View style={styles.modalTextContent}>
            <View style={styles.modalHeader}>
              <View style={styles.promotionModalHeader}>
                <Text style={styles.promotionModalTitle}>{selectedPromotion.title}</Text>
                <View style={[styles.discountBadge, styles.modalDiscountBadge]}>
                  <Text style={styles.discountText}>{selectedPromotion.discount}</Text>
                </View>
              </View>
              <TouchableOpacity 
                style={styles.closeButton}
                onPress={hideBottomSheet}
              >
                <Ionicons name="close" size={24} color={COLORS.dark} />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.promotionModalDescription}>
              {selectedPromotion.description}
            </Text>
            
            <Text style={styles.termsTitle}>Terms & Conditions:</Text>
            <Text style={styles.termsText}>{selectedPromotion.terms}</Text>
            
            <View style={styles.buttonGroup}>
              <TouchableOpacity 
                style={styles.usePromoButton}
                onPress={() => {
                  // Apply promotion logic here
                  hideBottomSheet();
                }}
              >
                <Text style={styles.usePromoButtonText}>Use This Promotion</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.seeMoreButton}
                onPress={() => {
                  hideBottomSheet();
                  handleNavigation('Promotions');
                }}
              >
                <Text style={styles.seeMoreButtonText}>View All Promotions</Text>
                <MaterialIcons name="arrow-forward" size={20} color={COLORS.secondary} />
              </TouchableOpacity>
            </View>
          </View>
        </>
      );
    }
    return null;
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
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
            <TouchableOpacity onPress={() => handleNavigation('profile')}>
              <Image 
                source={require('@/assets/images/profile.png')} 
                style={styles.profileIcon}
              />
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <MaterialIcons name="search" size={24} color={COLORS.primary} style={styles.searchIcon} />
            <TextInput
              placeholder="Search activities (Order, Reserve, etc)"
              value={searchQuery}
              onChangeText={handleSearch}
              style={styles.searchBar}
              placeholderTextColor={COLORS.primary}
            />
          </View>

          {/* Search Results */}
          {showSearchResults && (
            <View style={styles.searchResultsContainer}>
              <FlatList
                data={searchActivities}
                renderItem={renderSearchResult}
                keyExtractor={item => item.name}
                scrollEnabled={false}
              />
            </View>
          )}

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

          {/* Menu Options */}
          <Text style={styles.sectionTitle}>Menu Options</Text>
          <Carousel
            width={width * 0.9}
            height={180}
            data={menuOptions}
            renderItem={renderCarouselItem}
            style={{ alignSelf: 'center', marginBottom: 20 }}
          />

          {/* Popular Dishes */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Popular Dishes</Text>
            <TouchableOpacity onPress={() => handleNavigation('Menu')}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={featuredDishes}
            renderItem={renderMenuItem}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.menuList}
            keyExtractor={item => item.id}
          />

          {/* Promotions */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Special Offers</Text>
            <TouchableOpacity onPress={() => handleNavigation('Promotions')}>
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
              onPress={() => {
                setActiveTab(tab.name);
                handleNavigation(tab.screen);
              }}
            >
              <MaterialIcons 
                name={tab.icon as any} 
                size={24} 
                color={activeTab === tab.name ? COLORS.secondary : COLORS.dark} 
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

        {/* Bottom Sheet */}
        {sheetVisible && (
          <>
            <TouchableWithoutFeedback onPress={hideBottomSheet}>
              <View style={styles.overlay} />
            </TouchableWithoutFeedback>
            <PanGestureHandler
              onGestureEvent={onGestureEvent}
              onHandlerStateChange={onHandlerStateChange}
            >
              <Animated.View 
                style={[
                  styles.bottomSheet, 
                  { transform: [{ translateY }] }
                ]}
              >
                <View style={styles.sheetHeader}>
                  <View style={styles.sheetHandle} />
                </View>
                <ScrollView style={styles.sheetContent}>
                  {renderBottomSheetContent()}
                </ScrollView>
              </Animated.View>
            </PanGestureHandler>
          </>
        )}
      </View>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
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
    color: COLORS.primary,
  },
  subHeader: {
    fontSize: 14,
    color: COLORS.secondary,
    marginTop: 4,
  },
  profileIcon: {
    width: 45,
    height: 45,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: COLORS.secondary,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.light,
    borderRadius: 25,
    paddingHorizontal: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchBar: {
    flex: 1,
    paddingVertical: 12,
    color: COLORS.dark,
    fontSize: 16,
  },
  searchResultsContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 10,
    marginTop: -10,
    marginBottom: 10,
    padding: 10,
    shadowColor: COLORS.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  searchResultText: {
    marginLeft: 15,
    fontSize: 16,
    color: COLORS.dark,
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
    color: COLORS.primary,
  },
  seeAll: {
    color: COLORS.secondary,
    fontSize: 14,
    fontWeight: '600',
  },
  carouselItem: {
    borderRadius: 15,
    overflow: 'hidden',
    position: 'relative',
    elevation: 3,
    backgroundColor: COLORS.white,
    shadowColor: COLORS.dark,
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
    backgroundColor: 'rgba(133, 77, 39, 0.8)',
    padding: 15,
  },
  carouselTitle: {
    color: COLORS.light,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  carouselSubtitle: {
    color: COLORS.white,
    fontSize: 14,
    marginBottom: 10,
  },
  actionButton: {
    backgroundColor: COLORS.accent,
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  actionButtonText: {
    color: COLORS.primary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  menuList: {
    paddingBottom: 10,
  },
  menuItem: {
    width: 160,
    backgroundColor: COLORS.white,
    borderRadius: 15,
    marginRight: 15,
    paddingBottom: 15,
    shadowColor: COLORS.dark,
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
    color: COLORS.primary,
    marginBottom: 5,
  },
  menuPrice: {
    fontSize: 14,
    color: COLORS.secondary,
    fontWeight: 'bold',
  },
  addButton: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: COLORS.secondary,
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
    backgroundColor: COLORS.white,
    borderRadius: 15,
    marginRight: 15,
    overflow: 'hidden',
    shadowColor: COLORS.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  promotionImage: {
    width: '100%',
    height: 120,
  },
  promotionContent: {
    padding: 15,
  },
  promotionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 5,
  },
  promotionDescription: {
    fontSize: 14,
    color: COLORS.dark,
    marginBottom: 10,
  },
  detailsButton: {
    alignSelf: 'flex-start',
  },
  detailsButtonText: {
    color: COLORS.secondary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  discountBadge: {
    backgroundColor: COLORS.light,
    padding: 8,
    borderRadius: 12,
    height: 40,
    width: 70,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  discountText: {
    color: COLORS.secondary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  tabBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: COLORS.white,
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
    color: COLORS.dark,
    marginTop: 5,
  },
  activeTabText: {
    color: COLORS.secondary,
    fontWeight: 'bold',
  },
  bottomSpacer: {
    height: 20,
  },
  // Bottom Sheet Styles
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  bottomSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
    maxHeight: height * 0.85,
  },
  sheetHeader: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 10,
  },
  sheetHandle: {
    width: 40,
    height: 5,
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  sheetContent: {
    paddingHorizontal: 20,
  },
  // Modal Content Styles
  modalTextContent: {
    paddingHorizontal: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  closeButton: {
    padding: 5,
  },
  modalFoodImage: {
    width: '100%',
    height: 200,
    marginBottom: 20,
  },
  modalPromotionImage: {
    width: '100%',
    height: 150,
    marginBottom: 20,
  },
  modalFoodTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.primary,
    flex: 1,
  },
  modalFoodPrice: {
    fontSize: 20,
    color: COLORS.secondary,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  modalFoodDescription: {
    fontSize: 16,
    color: COLORS.dark,
    marginBottom: 30,
    lineHeight: 24,
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 30,
    width: 150,
    alignSelf: 'center',
  },
  quantityButton: {
    borderWidth: 2,
    borderColor: COLORS.secondary,
    borderRadius: 25,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  buttonGroup: {
    marginTop: 20,
  },
  addToCartButton: {
    backgroundColor: COLORS.secondary,
    padding: 15,
    borderRadius: 25,
    alignItems: 'center',
    marginBottom: 15,
  },
  addToCartButtonText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 18,
  },
  seeMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    borderRadius: 25,
  },
  seeMoreButtonText: {
    color: COLORS.secondary,
    fontWeight: 'bold',
    fontSize: 16,
    marginRight: 10,
  },
  // Promotion Modal Styles
  promotionModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    flexWrap: 'wrap',
    flex: 1,
  },
  modalDiscountBadge: {
    marginLeft: 10,
    height: 40,
    width: 100,
  },
  promotionModalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.primary,
    flex: 1,
  },
  promotionModalDescription: {
    fontSize: 16,
    color: COLORS.dark,
    marginBottom: 20,
    lineHeight: 24,
  },
  termsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 10,
  },
  termsText: {
    fontSize: 14,
    color: COLORS.dark,
    marginBottom: 20,
    lineHeight: 22,
  },
  usePromoButton: {
    backgroundColor: COLORS.secondary,
    padding: 15,
    borderRadius: 25,
    alignItems: 'center',
    marginBottom: 15,
  },
  usePromoButtonText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 18,
  },
});

export default HomeScreen;