import { FontAwesome } from '@expo/vector-icons';
import moment from 'moment';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { fetchWeather, fetchWeatherForDate, getWeatherDescription, searchCity } from '../api/weatherapi';

/* ─── constants ─── */
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = moment.months();

/* ─── theme ─── */
const THEME = {
    primary: '#6C5CE7',      // Soft Purple for selection
    secondary: '#00b894',    // Teal for today
    bg: '#F8F9FA',           // Off-white app background
    cardBg: '#FFFFFF',
    textDark: '#2D3436',
    textLight: '#B2BEC3',
    shadow: '#000',
    selectedText: '#FFF',
};

/* ─── helpers ─── */
const dateKey = (y, m, d) =>
    `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/* ───────── Weather Card ───────── */
const WeatherCard = ({ item }) => {
    const desc = getWeatherDescription(item.code);

    // Choose icon based on weather code (simplified)
    let iconName = 'sun-o'; // default
    if (item.code > 3) iconName = 'cloud';
    if (item.code > 50) iconName = 'tint'; // rain/drizzle
    if (item.code > 70) iconName = 'snowflake-o';
    if (item.code > 90) iconName = 'bolt';

    return (
        <View style={styles.weatherCard}>
            <View style={styles.weatherHeader}>
                <View style={styles.weatherIconWrap}>
                    <FontAwesome name={iconName} size={20} color={THEME.primary} />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.titleEn}>{moment(item.date).format('dddd')}</Text>
                    <Text style={styles.dateSub}>
                        {moment(item.date).format('DD MMM YYYY')}
                    </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.tempHigh}>{item.max}°</Text>
                    <Text style={styles.tempLow}>{item.min}°</Text>
                </View>
            </View>
            <View style={{ marginTop: 8 }}>
                <Text style={styles.descText}>{desc}</Text>
            </View>
        </View>
    );
};

/* ───────── Calendar Grid ───────── */
function CalendarGrid({ year, month, marked, onMonthChange, onDateClick }) {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const prevMonth = month === 0 ? { y: year - 1, m: 11 } : { y: year, m: month - 1 };
    const nextMonth = month === 11 ? { y: year + 1, m: 0 } : { y: year, m: month + 1 };

    const prevMonthDays = new Date(prevMonth.y, prevMonth.m + 1, 0).getDate();

    const leading = Array.from({ length: firstDay }, (_, i) => ({
        y: prevMonth.y,
        m: prevMonth.m,
        d: prevMonthDays - firstDay + i + 1,
        outside: true,
    }));

    const current = Array.from({ length: daysInMonth }, (_, i) => ({
        y: year,
        m: month,
        d: i + 1,
        outside: false,
    }));

    const cells = [...leading, ...current];
    while (cells.length % 7 !== 0) {
        const last = cells[cells.length - 1];
        cells.push({
            y: nextMonth.y,
            m: nextMonth.m,
            d: last.d + 1,
            outside: true,
        });
    }

    const renderCell = ({ item }) => {
        // const key = dateKey(item.y, item.m, item.d);
        const isToday = moment().isSame(moment([item.y, item.m, item.d]), 'day');

        return (
            <TouchableOpacity
                style={[
                    styles.cell,
                    {
                        borderColor: isToday ? THEME.secondary : 'transparent',
                        borderWidth: isToday ? 1.5 : 0,
                    },
                ]}
                onPress={() => onDateClick(item.y, item.m, item.d)}
            >
                <Text style={{
                    color: item.outside ? THEME.textLight : THEME.textDark,
                    fontWeight: isToday ? '700' : '400'
                }}>
                    {item.d}
                </Text>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.calCard}>
            {/* Header */}
            <View style={styles.calHead}>
                <Pressable onPress={() => onMonthChange(prevMonth)} style={styles.navBtn}>
                    <Text style={styles.chev}>‹</Text>
                </Pressable>

                <Text style={styles.monthLabel}>
                    {MONTHS[month]} <Text style={{ fontWeight: '300' }}>{year}</Text>
                </Text>

                <Pressable onPress={() => onMonthChange(nextMonth)} style={styles.navBtn}>
                    <Text style={styles.chev}>›</Text>
                </Pressable>
            </View>

            {/* Weekday Labels */}
            <View style={styles.wkRow}>
                {WEEKDAYS.map(d => (
                    <Text key={d} style={styles.wkTxt}>
                        {d}
                    </Text>
                ))}
            </View>

            {/* Date Grid */}
            <FlatList
                data={cells}
                keyExtractor={(_, i) => String(i)}
                renderItem={renderCell}
                numColumns={7}
                scrollEnabled={false}
            />
        </View>
    );
}

/* ───────── MAIN SCREEN ───────── */
export default function CalendarScreen() {
    const now = moment();
    const [month, setMonth] = useState({ y: now.year(), m: now.month() });
    const [weatherList, setWeatherList] = useState([]);
    const [loading, setLoading] = useState(true);

    // City Selection
    const [cityQuery, setCityQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [selectedCity, setSelectedCity] = useState({
        name: 'Kathmandu',
        lat: 27.7172,
        lon: 85.3240,
        country: 'Nepal'
    });
    const [showResults, setShowResults] = useState(false);

    useEffect(() => {
        loadWeather();
    }, [selectedCity]);

    const loadWeather = () => {
        setLoading(true);
        fetchWeather(selectedCity.lat, selectedCity.lon).then(data => {
            if (data && data.daily) {
                // Transform data for list
                const { time, temperature_2m_max, temperature_2m_min, weathercode } = data.daily;
                const formatted = time.map((t, i) => ({
                    date: t,
                    max: temperature_2m_max[i],
                    min: temperature_2m_min[i],
                    code: weathercode[i]
                }));
                setWeatherList(formatted);
            } else {
                setWeatherList([]);
            }
            setLoading(false);
        });
    };

    const handleSearch = async (text) => {
        setCityQuery(text);
        if (text.length > 2) {
            const results = await searchCity(text);
            setSearchResults(results);
            setShowResults(true);
        } else {
            setSearchResults([]);
            setShowResults(false);
        }
    };

    const selectCity = (city) => {
        setSelectedCity({
            name: city.name,
            lat: city.latitude,
            lon: city.longitude,
            country: city.country
        });
        setCityQuery('');
        setSearchResults([]);
        setShowResults(false);
    };

    const handleDateClick = async (y, m, d) => {
        const dateStr = dateKey(y, m, d);

        // Show simplified loading feedback (could be better UI)
        // Alert.alert("Fetching...", `Getting weather for ${dateStr}`);

        try {
            const data = await fetchWeatherForDate(selectedCity.lat, selectedCity.lon, dateStr);
            if (data && data.daily && data.daily.time && data.daily.time.length > 0) {
                const max = data.daily.temperature_2m_max[0];
                const min = data.daily.temperature_2m_min[0];
                const code = data.daily.weathercode[0];
                const desc = getWeatherDescription(code);

                Alert.alert(
                    `Weather on ${moment(dateStr).format('DD MMM YYYY')}`,
                    `City: ${selectedCity.name}\nCondition: ${desc}\nMax: ${max}°C\nMin: ${min}°C`
                );
            } else {
                Alert.alert("No Data", `Could not fetch weather for ${dateStr}. Only 7-day forecast or recent history might be available.`);
            }
        } catch (e) {
            Alert.alert("Error", "Failed to fetch weather data.");
        }
    };

    return (
        <View style={styles.container}>
            {/* City Search */}
            <View style={styles.searchContainer}>
                <View style={styles.inputWrapper}>
                    <FontAwesome name="search" size={16} color={THEME.textLight} style={{ marginRight: 10 }} />
                    <TextInput
                        placeholder="Search city for weather..."
                        style={styles.searchInput}
                        placeholderTextColor={THEME.textLight}
                        value={cityQuery}
                        onChangeText={handleSearch}
                    />
                </View>

                {!showResults && (
                    <View style={styles.currentCity}>
                        <FontAwesome name="map-marker" size={14} color={THEME.primary} style={{ marginRight: 6 }} />
                        <Text style={styles.cityText}>
                            {selectedCity.name}, {selectedCity.country}
                        </Text>
                    </View>
                )}
            </View>

            {/* Results Dropdown */}
            {showResults && searchResults.length > 0 && (
                <View style={styles.resultsList}>
                    {searchResults.map(city => (
                        <TouchableOpacity
                            key={city.id}
                            style={styles.resultItem}
                            onPress={() => selectCity(city)}
                        >
                            <Text style={styles.resultText}>{city.name}, {city.countryCode}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            <FlatList
                ListHeaderComponent={
                    <>
                        <CalendarGrid
                            year={month.y}
                            month={month.m}
                            marked={{}}
                            onMonthChange={setMonth}
                            onDateClick={handleDateClick}
                        />
                        <View style={styles.sectionHeader}>
                            <Text style={styles.heading}>7-Day Forecast</Text>
                        </View>
                    </>
                }
                data={weatherList}
                keyExtractor={i => i.date}
                renderItem={({ item }) => <WeatherCard item={item} />}
                contentContainerStyle={{ paddingBottom: 40 }}
                ListEmptyComponent={
                    loading ? (
                        <ActivityIndicator size="large" color={THEME.primary} style={{ marginTop: 20 }} />
                    ) : (
                        <Text style={styles.empty}>No weather data available</Text>
                    )
                }
                showsVerticalScrollIndicator={false}
            />
        </View>
    );
}

/* ─── styles ─── */
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME.bg,
        paddingHorizontal: 20,
        paddingTop: 50,
    },
    // Search
    searchContainer: {
        marginBottom: 20,
        zIndex: 10,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: THEME.cardBg,
        borderRadius: 12,
        paddingHorizontal: 15,
        height: 50,
        shadowColor: THEME.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        color: THEME.textDark,
        height: '100%',
    },
    currentCity: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        paddingLeft: 5,
    },
    cityText: {
        color: THEME.secondary,
        fontWeight: '600',
        fontSize: 14,
    },
    resultsList: {
        position: 'absolute',
        top: 60,
        left: 20,
        right: 20,
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 5,
        zIndex: 100,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    resultItem: {
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    resultText: {
        fontSize: 14,
        color: '#333',
    },

    // Calendar Card
    calCard: {
        backgroundColor: THEME.cardBg,
        borderRadius: 20,
        padding: 20,
        marginBottom: 20,
        shadowColor: THEME.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
        zIndex: 1,
    },
    calHead: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    monthLabel: {
        fontSize: 18,
        fontWeight: '700',
        color: THEME.textDark,
        letterSpacing: 0.5,
    },
    navBtn: {
        width: 36,
        height: 36,
        backgroundColor: '#F0F3F7',
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    chev: {
        fontSize: 20,
        color: THEME.textDark,
        marginTop: -2,
    },
    wkRow: {
        flexDirection: 'row',
        marginBottom: 10,
    },
    wkTxt: {
        flex: 1,
        textAlign: 'center',
        fontSize: 12,
        fontWeight: '600',
        color: THEME.textLight,
        textTransform: 'uppercase',
    },
    // Grid Cells
    cell: {
        flex: 1,
        aspectRatio: 1,
        alignItems: 'center',
        justifyContent: 'center',
        margin: 2,
        borderRadius: 100,
    },

    // Header
    sectionHeader: {
        marginBottom: 15,
        paddingHorizontal: 5,
    },
    heading: {
        fontSize: 16,
        fontWeight: '700',
        color: THEME.textDark,
    },

    // Weather Card
    weatherCard: {
        backgroundColor: THEME.cardBg,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        shadowColor: THEME.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 6,
        elevation: 2,
    },
    weatherHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    weatherIconWrap: {
        width: 40,
        height: 40,
        backgroundColor: '#F3E5F5',
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    titleEn: {
        fontSize: 16,
        fontWeight: '600',
        color: THEME.textDark,
        marginBottom: 2,
    },
    dateSub: {
        fontSize: 12,
        color: THEME.textLight,
    },
    tempHigh: {
        fontSize: 16,
        fontWeight: '700',
        color: THEME.textDark,
    },
    tempLow: {
        fontSize: 12,
        color: THEME.textLight,
        textAlign: 'right',
    },
    descText: {
        color: '#636E72',
        fontSize: 14,
    },
    empty: {
        textAlign: 'center',
        marginTop: 20,
        color: THEME.textLight,
    },
});
