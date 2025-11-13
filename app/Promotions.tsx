import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    Dimensions,
    FlatList,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

// Earthy Color Palette
const COLORS = {
  primary: '#854d27',    // Dark brown
  secondary: '#dd7230',  // Rust orange
  accent: '#f4c95d',     // Golden yellow
  light: '#e7e393',      // Pale yellow
  dark: '#04030f',       // Almost black
  white: '#FFFFFF',
};

const { width } = Dimensions.get('window');

interface PromotionItem {
  id: string;
  title: string;
  description: string;
  discount: string;
  terms: string;
  image: any;
  expiry: string;
}

const promotions: PromotionItem[] = [
  {
    id: '1',
    title: 'Weekend Feast Special',
    description: 'Enjoy 20% off on all main courses every weekend. Perfect for family gatherings and friend meetups!',
    discount: '20% OFF',
    terms: 'Valid every Friday to Sunday. Not applicable with other offers. Minimum order of KES 1,500.',
    image: require('@/assets/images/pilau.jpeg'),
    expiry: 'Offer ends: 31 Dec 2023'
  },
  {
    id: '2',
    title: 'Happy Hour Bonanza',
    description: '50% off all drinks from 4-6pm weekdays. Cocktails, beers, wines - all included!',
    discount: '50% OFF',
    terms: 'Available Monday to Friday 4-6pm. Limited to selected drinks. Maximum 3 drinks per person.',
    image: require('@/assets/images/asian.jpeg'),
    expiry: 'Ongoing'
  },
  {
    id: '3',
    title: 'Student Discount',
    description: '15% off for students with valid ID. Great food at campus-friendly prices!',
    discount: '15% OFF',
    terms: 'Must present valid student ID. Applicable to food only. Not valid during weekends.',
    image: require('@/assets/images/categories.jpeg'),
    expiry: 'Ongoing'
  },
  {
    id: '4',
    title: 'Family Package',
    description: 'Special family bundle: 4 main courses + 4 drinks + dessert for only KES 3,999 (Value: KES 5,500)',
    discount: '27% OFF',
    terms: 'Valid for groups of 4. Must order as package. Available all day.',
    image: require('@/assets/images/chocolate.jpg'),
    expiry: 'Offer ends: 30 Nov 2023'
  },
  {
    id: '5',
    title: 'Early Bird Breakfast',
    description: '25% off all breakfast items ordered before 9am. Start your day right!',
    discount: '25% OFF',
    terms: 'Valid 6am-9am daily. Dine-in only. Includes full breakfast menu.',
    image: require('@/assets/images/burger.jpeg'),
    expiry: 'Ongoing'
  },
];

const SpecialOffersScreen: React.FC = () => {
  const router = useRouter();

  const renderPromotion = ({ item }: { item: PromotionItem }) => (
    <View style={styles.promotionCard}>
      <Image source={item.image} style={styles.promotionImage} />
      <View style={styles.promotionBadge}>
        <Text style={styles.discountText}>{item.discount}</Text>
      </View>
      
      <View style={styles.promotionContent}>
        <Text style={styles.promotionTitle}>{item.title}</Text>
        <Text style={styles.promotionDescription}>{item.description}</Text>
        
        <View style={styles.expiryTag}>
          <Ionicons name="time-outline" size={16} color={COLORS.white} />
          <Text style={styles.expiryText}>{item.expiry}</Text>
        </View>
        
        <TouchableOpacity 
          style={styles.detailsButton}
          onPress={() => router.push(`/promotion-details/${item.id}`)}
        >
          <Text style={styles.detailsButtonText}>View Details</Text>
          <MaterialIcons name="arrow-forward" size={20} color={COLORS.secondary} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.contentContainer}>
        {/* Header */}
        <View style={styles.headerContainer}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
          </TouchableOpacity>
          <Text style={styles.header}>Special Offers</Text>
          <View style={{ width: 24 }} /> {/* Spacer for alignment */}
        </View>

        {/* Promo Banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>LIMITED TIME OFFERS!</Text>
          <Text style={styles.bannerSubtitle}>Exclusive deals just for you</Text>
          <View style={styles.bannerDecoration} />
        </View>

        {/* Main Promotions List */}
        <View>
          <Text style={styles.sectionTitle}>Current Promotions</Text>
          <FlatList
            data={promotions}
            renderItem={renderPromotion}
            scrollEnabled={false}
            contentContainerStyle={styles.promotionList}
          />
        </View>

        {/* How to Redeem */}
        <View style={styles.howToRedeem}>
          <Text style={styles.howToTitle}>How to Redeem Offers</Text>
          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <Text style={styles.stepText}>Show the offer to your server when ordering</Text>
          </View>
          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <Text style={styles.stepText}>Present any required ID for verification</Text>
          </View>
          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <Text style={styles.stepText}>Enjoy your discounted meal!</Text>
          </View>
        </View>

        {/* Newsletter Signup */}
        <View style={styles.newsletter}>
          <Text style={styles.newsletterTitle}>Want More Deals?</Text>
          <Text style={styles.newsletterText}>Subscribe to get exclusive offers straight to your inbox</Text>
          <TouchableOpacity style={styles.subscribeButton}>
            <Text style={styles.subscribeButtonText}>Subscribe Now</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  contentContainer: {
    paddingBottom: 30,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 10,
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  banner: {
    backgroundColor: COLORS.primary,
    padding: 25,
    margin: 20,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  bannerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.accent,
    marginBottom: 5,
  },
  bannerSubtitle: {
    fontSize: 16,
    color: COLORS.light,
    marginBottom: 10,
  },
  bannerDecoration: {
    position: 'absolute',
    width: 150,
    height: 150,
    backgroundColor: COLORS.secondary,
    borderRadius: 75,
    right: -50,
    top: -50,
    opacity: 0.2,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginHorizontal: 20,
    marginBottom: 15,
    marginTop: 10,
  },
  promotionList: {
    paddingHorizontal: 15,
  },
  promotionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    marginBottom: 20,
    overflow: 'hidden',
    shadowColor: COLORS.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  promotionImage: {
    width: '100%',
    height: 180,
  },
  promotionBadge: {
    position: 'absolute',
    top: 15,
    right: 15,
    backgroundColor: COLORS.accent,
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  discountText: {
    color: COLORS.primary,
    fontWeight: 'bold',
    fontSize: 16,
  },
  promotionContent: {
    padding: 20,
  },
  promotionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 10,
  },
  promotionDescription: {
    fontSize: 16,
    color: COLORS.dark,
    marginBottom: 15,
    lineHeight: 22,
  },
  expiryTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondary,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 15,
    alignSelf: 'flex-start',
    marginBottom: 15,
  },
  expiryText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 5,
  },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    borderRadius: 25,
  },
  detailsButtonText: {
    color: COLORS.secondary,
    fontWeight: 'bold',
    fontSize: 16,
    marginRight: 5,
  },
  howToRedeem: {
    backgroundColor: COLORS.light,
    margin: 20,
    padding: 20,
    borderRadius: 15,
  },
  howToTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 15,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  stepNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  stepNumberText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
  stepText: {
    fontSize: 16,
    color: COLORS.dark,
    flex: 1,
  },
  newsletter: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.light,
    margin: 20,
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
  },
  newsletterTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 5,
  },
  newsletterText: {
    fontSize: 14,
    color: COLORS.dark,
    marginBottom: 15,
    textAlign: 'center',
  },
  subscribeButton: {
    backgroundColor: COLORS.secondary,
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 25,
  },
  subscribeButtonText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default SpecialOffersScreen;