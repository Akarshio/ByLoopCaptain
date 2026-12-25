import React from 'react';
import {
  AccountBalance as MaterialAccountBalance, AccountBalanceWallet as MaterialAccountBalanceWallet,
  Add as MaterialAdd, ArrowBack as MaterialArrowBack, ArrowForward as MaterialArrowForward,
  Badge as MaterialBadge, BeachAccess as MaterialBeachAccess, Bookmark as MaterialBookmark,
  Call as MaterialCall, Cancel as MaterialCancel, Chat as MaterialChat, Check as MaterialCheck,
  CheckCircle as MaterialCheckCircle, ChevronRight as MaterialChevronRight, Close as MaterialClose,
  ContactPhone as MaterialContactPhone, CreditCard as MaterialCreditCard, Description as MaterialDescription,
  DoubleArrow as MaterialDoubleArrow, ElectricMoped as MaterialElectricMoped, EditNote as MaterialEditNote,
  Expand as MaterialExpandMore, Face as MaterialFace, Favorite as MaterialFavorite, Group as MaterialGroup,
  Help as MaterialHelpOutline, History as MaterialHistory, Home as MaterialHome, HourglassTop as MaterialHourglassTop,
  LocalHospital as MaterialLocalHospital, Sell as MaterialLocalOffer, LocationOn as MaterialLocationOn,
  Logout as MaterialLogout, Map as MaterialMap, MenuBook as MaterialMenuBook, Mic as MaterialMic,
  MyLocation as MaterialMyLocation, NotificationsActive as MaterialNotificationsActive, Payments as MaterialPayments,
  Person as MaterialPerson, PersonAlert as MaterialPersonAlert, PhotoCamera as MaterialPhotoCamera,
  PowerSettingsNew as MaterialPowerSettingsNew, PriorityHigh as MaterialPriorityHigh, Print as MaterialPrint,
  QrCode2 as MaterialQrCode2, ToggleOff as MaterialToggleOff, ToggleOn as MaterialToggleOn,
  ReceiptLong as MaterialReceiptLong, Remove as MaterialRemove, Restaurant as MaterialRestaurant,
  Schedule as MaterialSchedule, Search as MaterialSearch, Settings as MaterialSettings,
  ShareLocation as MaterialShareLocation, Shield as MaterialShield, ShoppingBag as MaterialShoppingBag,
  Signpost as MaterialSignpost, Sos as MaterialSos, Star as MaterialStar, Storefront as MaterialStorefront,
  Straight as MaterialStraight, TrendingUp as MaterialTrendingUp, Tune as MaterialTune,
  SupportAgent as MaterialSupportAgent, Timer as MaterialTimer, Train as MaterialTrain,
  Translate as MaterialTranslate, TwoWheeler as MaterialTwoWheeler, TurnRight as MaterialTurnRight,
  Verified as MaterialVerified, VerifiedUser as MaterialVerifiedUser,
} from '@material-symbols-svg/react-native/outlined/w400';
import type { SvgProps } from 'react-native-svg';

export type IconProps = SvgProps & { size?: number; color?: string; fill?: string; filled?: boolean; strokeWidth?: number };
type MaterialIcon = React.ComponentType<IconProps>;
const exportIcon = (Icon: MaterialIcon, FilledIcon?: MaterialIcon): React.FC<IconProps> => {
  const Wrapped: React.FC<IconProps> = ({size = 24, color = '#17191C', fill, filled = false, ...props}) => {
    const Glyph = FilledIcon && (filled || (fill !== undefined && fill !== 'transparent')) ? FilledIcon : Icon;
    return <Glyph width={size} height={size} size={size} color={color} {...props} />;
  };
  Wrapped.displayName = 'MaterialSymbol';
  return Wrapped;
};

// Compatibility names keep existing screen wiring stable while rendering the exact Material Symbols family.
export const Activity = exportIcon(MaterialReceiptLong);
export const ArrowDownToLine = exportIcon(MaterialPayments);
export const ArrowLeft = exportIcon(MaterialArrowBack);
export const ArrowRight = exportIcon(MaterialArrowForward);
export const Bell = exportIcon(MaterialNotificationsActive);
export const Bike = exportIcon(MaterialTwoWheeler);
export const CalendarDays = exportIcon(MaterialSchedule);
export const Check = exportIcon(MaterialCheck);
export const CheckCircle = exportIcon(MaterialCheckCircle);
export const CheckCircle2 = exportIcon(MaterialCheckCircle);
export const ChevronDown = exportIcon(MaterialExpandMore);
export const ChevronRight = exportIcon(MaterialChevronRight);
export const CircleHelp = exportIcon(MaterialHelpOutline);
export const ClipboardList = exportIcon(MaterialReceiptLong);
export const Clock3 = exportIcon(MaterialSchedule);
export const CreditCard = exportIcon(MaterialCreditCard);
export const FileText = exportIcon(MaterialDescription);
export const Headset = exportIcon(MaterialSupportAgent);
export const Heart = exportIcon(MaterialFavorite);
export const HelpCircle = exportIcon(MaterialHelpOutline);
export const History = exportIcon(MaterialHistory);
export const Home = exportIcon(MaterialHome);
export const Hourglass = exportIcon(MaterialHourglassTop);
export const Languages = exportIcon(MaterialTranslate);
export const LogOut = exportIcon(MaterialLogout);
export const MapPin = exportIcon(MaterialLocationOn);
export const Map = exportIcon(MaterialMap);
export const MessageCircle = exportIcon(MaterialChat);
export const Mic = exportIcon(MaterialMic);
export const Minus = exportIcon(MaterialRemove);
export const Navigation = exportIcon(MaterialStraight);
export const Phone = exportIcon(MaterialCall);
export const Plus = exportIcon(MaterialAdd);
export const Search = exportIcon(MaterialSearch);
export const Settings = exportIcon(MaterialSettings);
export const ShieldAlert = exportIcon(MaterialSos);
export const ShieldCheck = exportIcon(MaterialShield);
export const SlidersHorizontal = exportIcon(MaterialTune);
export const Smartphone = exportIcon(MaterialContactPhone);
export const Star = exportIcon(MaterialStar);
export const Store = exportIcon(MaterialStorefront);
export const Tag = exportIcon(MaterialLocalOffer);
export const Timer = exportIcon(MaterialTimer);
export const ToggleLeft = exportIcon(MaterialToggleOff);
export const ToggleRight = exportIcon(MaterialToggleOn);
export const Trash2 = exportIcon(MaterialRemove);
export const TrendingUp = exportIcon(MaterialTrendingUp);
export const UserRound = exportIcon(MaterialPerson);
export const Users = exportIcon(MaterialGroup);
export const Utensils = exportIcon(MaterialRestaurant);
export const Wallet = exportIcon(MaterialAccountBalanceWallet);
export const X = exportIcon(MaterialClose);
export const XCircle = exportIcon(MaterialCancel);

// Reference-specific Material Symbols used by individual flows and profile settings.
export const BeachAccess = exportIcon(MaterialBeachAccess);
export const Print = exportIcon(MaterialPrint);
export const Train = exportIcon(MaterialTrain);
export const MyLocation = exportIcon(MaterialMyLocation);
export const Moped = exportIcon(MaterialElectricMoped);
export const PowerSettings = exportIcon(MaterialPowerSettingsNew);
export const QrCode = exportIcon(MaterialQrCode2);
export const MenuBook = exportIcon(MaterialMenuBook);
export const RestaurantMenu = exportIcon(MaterialMenuBook);
export const Priority = exportIcon(MaterialPriorityHigh);
export const PersonAlert = exportIcon(MaterialPersonAlert);
export const Contact = exportIcon(MaterialContactPhone);
export const LocalHospital = exportIcon(MaterialLocalHospital);
export const ShareLocation = exportIcon(MaterialShareLocation);
export const Signpost = exportIcon(MaterialSignpost);
export const TurnRight = exportIcon(MaterialTurnRight);
export const Verified = exportIcon(MaterialVerified);
export const Face = exportIcon(MaterialFace);
export const DoubleArrow = exportIcon(MaterialDoubleArrow);
export const PhotoCamera = exportIcon(MaterialPhotoCamera);
export const PowerSettingsNew = exportIcon(MaterialPowerSettingsNew);
export const EditNote = exportIcon(MaterialEditNote);
export const AccountBalance = exportIcon(MaterialAccountBalance);
export const Payment = exportIcon(MaterialPayments);
export const ShoppingBag = exportIcon(MaterialShoppingBag);

// Exact Stitch symbol names that are used directly by the reference HTML.
export const Badge = exportIcon(MaterialBadge);
export const Bookmark = exportIcon(MaterialBookmark);
export const HelpOutline = exportIcon(MaterialHelpOutline);
export const VerifiedUser = exportIcon(MaterialVerifiedUser);
