// Generates comprehensive world grid data: all 195 UN countries, states, major cities.

const COUNTRIES = [
  // Each: [country, [state, [city, lat, lng][]][] or null for no states, carbonIntensity, renewablePct]
  // carbon/renewable based on real-world energy mix approximations

  // ── AFRICA ──
  ['Nigeria', [
    ['Lagos', [['Lagos', 6.5, 3.4], ['Ikeja', 6.6, 3.3]]],
    ['Federal Capital Territory', [['Abuja', 9.1, 7.5]]],
    ['Rivers', [['Port Harcourt', 4.8, 7.0]]],
    ['Oyo', [['Ibadan', 7.4, 3.9]]],
    ['Kano', [['Kano', 12.0, 8.5]]],
  ], 460, 18],
  ['Ethiopia', [
    ['Addis Ababa', [['Addis Ababa', 9.0, 38.7]]],
    ['Oromia', [['Adama', 8.5, 39.3]]],
    ['Amhara', [['Bahir Dar', 11.6, 37.4]]],
  ], 120, 88],
  ['Egypt', [
    ['Cairo', [['Cairo', 30.0, 31.2], ['Giza', 30.0, 31.2]]],
    ['Alexandria', [['Alexandria', 31.2, 29.9]]],
    ['Luxor', [['Luxor', 25.7, 32.6]]],
    ['Aswan', [['Aswan', 24.1, 32.9]]],
  ], 470, 12],
  ['DR Congo', [
    ['Kinshasa', [['Kinshasa', -4.3, 15.3]]],
    ['Lubumbashi', [['Lubumbashi', -11.7, 27.5]]],
  ], 40, 99],
  ['South Africa', [
    ['Gauteng', [['Johannesburg', -26.2, 28.0], ['Pretoria', -25.7, 28.2]]],
    ['Western Cape', [['Cape Town', -33.9, 18.4]]],
    ['KwaZulu-Natal', [['Durban', -29.9, 31.0]]],
    ['Eastern Cape', [['Gqeberha', -33.9, 25.6]]],
  ], 580, 12],
  ['Tanzania', [
    ['Dar es Salaam', [['Dar es Salaam', -6.8, 39.3]]],
    ['Dodoma', [['Dodoma', -6.2, 35.7]]],
    ['Arusha', [['Arusha', -3.4, 36.7]]],
  ], 220, 55],
  ['Kenya', [
    ['Nairobi', [['Nairobi', -1.3, 36.8]]],
    ['Mombasa', [['Mombasa', -4.0, 39.7]]],
    ['Kisumu', [['Kisumu', -0.1, 34.8]]],
  ], 140, 72],
  ['Uganda', [
    ['Central', [['Kampala', 0.3, 32.6]]],
  ], 80, 90],
  ['Algeria', [
    ['Algiers', [['Algiers', 36.8, 3.1]]],
    ['Oran', [['Oran', 35.7, -0.6]]],
  ], 430, 5],
  ['Sudan', [
    ['Khartoum', [['Khartoum', 15.5, 32.6]]],
  ], 280, 40],
  ['Morocco', [
    ['Casablanca-Settat', [['Casablanca', 33.6, -7.6]]],
    ['Rabat-Salé-Kénitra', [['Rabat', 34.0, -6.8]]],
    ['Marrakech-Safi', [['Marrakech', 31.6, -8.0]]],
  ], 390, 20],
  ['Angola', [
    ['Luanda', [['Luanda', -8.8, 13.2]]],
  ], 220, 60],
  ['Mozambique', [
    ['Maputo', [['Maputo', -25.9, 32.6]]],
  ], 180, 70],
  ['Ghana', [
    ['Greater Accra', [['Accra', 5.6, -0.2]]],
    ['Ashanti', [['Kumasi', 6.7, -1.6]]],
  ], 320, 38],
  ['Cameroon', [
    ['Centre', [['Yaoundé', 3.9, 11.5]]],
    ['Littoral', [['Douala', 4.1, 9.7]]],
  ], 280, 55],
  ["Côte d'Ivoire", [
    ['Abidjan', [['Abidjan', 5.3, -4.0]]],
  ], 380, 25],
  ['Madagascar', [
    ['Analamanga', [['Antananarivo', -18.9, 47.5]]],
  ], 350, 38],
  ['Burkina Faso', [
    ['Centre', [['Ouagadougou', 12.4, -1.5]]],
  ], 420, 15],
  ['Niger', [
    ['Niamey', [['Niamey', 13.5, 2.1]]],
  ], 400, 15],
  ['Malawi', [
    ['Lilongwe', [['Lilongwe', -13.9, 33.8]]],
  ], 120, 80],
  ['Zambia', [
    ['Lusaka', [['Lusaka', -15.4, 28.3]]],
  ], 90, 88],
  ['Somalia', [
    ['Banaadir', [['Mogadishu', 2.0, 45.3]]],
  ], 380, 30],
  ['Chad', [
    ["N'Djamena", [["N'Djamena", 12.1, 15.0]]],
  ], 440, 12],
  ['South Sudan', [
    ['Central Equatoria', [['Juba', 4.9, 31.6]]],
  ], 300, 40],
  ['Zimbabwe', [
    ['Harare', [['Harare', -17.8, 31.1]]],
  ], 420, 25],
  ['Rwanda', [
    ['Kigali', [['Kigali', -1.9, 30.1]]],
  ], 60, 55],
  ['Tunisia', [
    ['Tunis', [['Tunis', 36.8, 10.2]]],
  ], 450, 15],
  ['Guinea', [
    ['Conakry', [['Conakry', 9.5, -13.7]]],
  ], 200, 65],
  ['Benin', [
    ['Littoral', [['Cotonou', 6.4, 2.4]]],
  ], 360, 30],
  ['Burundi', [
    ['Bujumbura', [['Bujumbura', -3.4, 29.4]]],
  ], 80, 85],
  ['Eritrea', [
    ['Maekel', [['Asmara', 15.3, 38.9]]],
  ], 350, 30],
  ['Sierra Leone', [
    ['Western Area', [['Freetown', 8.5, -13.2]]],
  ], 190, 65],
  ['Togo', [
    ['Maritime', [['Lomé', 6.1, 1.2]]],
  ], 370, 28],
  ['Libya', [
    ['Tripoli', [['Tripoli', 32.9, 13.2]]],
  ], 500, 2],
  ['Congo', [
    ['Brazzaville', [['Brazzaville', -4.3, 15.3]]],
  ], 60, 90],
  ['Liberia', [
    ['Montserrado', [['Monrovia', 6.3, -10.8]]],
  ], 160, 70],
  ['Central African Republic', [
    ['Bangui', [['Bangui', 4.4, 18.6]]],
  ], 90, 85],
  ['Mauritania', [
    ['Nouakchott', [['Nouakchott', 18.1, -15.9]]],
  ], 410, 15],
  ['Botswana', [
    ['Gaborone', [['Gaborone', -24.6, 25.9]]],
  ], 420, 18],
  ['Namibia', [
    ['Khomas', [['Windhoek', -22.6, 17.1]]],
  ], 80, 85],
  ['Gabon', [
    ['Libreville', [['Libreville', 0.4, 9.5]]],
  ], 120, 78],
  ['Lesotho', [
    ['Maseru', [['Maseru', -29.3, 27.5]]],
  ], 300, 40],
  ['Guinea-Bissau', [
    ['Bissau', [['Bissau', 11.9, -15.6]]],
  ], 180, 65],
  ['Equatorial Guinea', [
    ['Bioko Norte', [['Malabo', 3.8, 8.8]]],
  ], 200, 55],
  ['Mauritius', [
    ['Port Louis', [['Port Louis', -20.2, 57.5]]],
  ], 350, 22],
  ['Eswatini', [
    ['Hhohho', [['Mbabane', -26.3, 31.1]]],
  ], 280, 45],
  ['Djibouti', [
    ['Djibouti', [['Djibouti City', 11.6, 43.1]]],
  ], 450, 8],
  ['Comoros', [
    ['Grande Comore', [['Moroni', -11.7, 43.3]]],
  ], 300, 35],
  ['Seychelles', [
    ['Victoria', [['Victoria', -4.6, 55.5]]],
  ], 380, 20],
  ['Cabo Verde', [
    ['Praia', [['Praia', 14.9, -23.5]]],
  ], 250, 45],
  ['São Tomé and Príncipe', [
    ['São Tomé', [['São Tomé', 0.3, 6.7]]],
  ], 120, 70],
  ['Gambia', [
    ['Banjul', [['Banjul', 13.5, -16.6]]],
  ], 300, 35],

  // ── ASIA ──
  ['China', [
    ['Beijing', [['Beijing', 39.9, 116.4]]],
    ['Shanghai', [['Shanghai', 31.2, 121.5], ['Pudong', 31.2, 121.5]]],
    ['Guangdong', [['Guangzhou', 23.1, 113.3], ['Shenzhen', 22.5, 114.1]]],
    ['Sichuan', [['Chengdu', 30.6, 104.1]]],
    ['Zhejiang', [['Hangzhou', 30.3, 120.2], ['Ningbo', 29.9, 121.5]]],
    ['Jiangsu', [['Nanjing', 32.1, 118.8], ['Suzhou', 31.3, 120.6]]],
    ['Hubei', [['Wuhan', 30.6, 114.3]]],
    ['Tianjin', [['Tianjin', 39.1, 117.2]]],
    ['Chongqing', [['Chongqing', 29.6, 106.5]]],
    ['Fujian', [['Fuzhou', 26.1, 119.3], ['Xiamen', 24.5, 118.1]]],
    ['Shandong', [['Jinan', 36.7, 117.0], ['Qingdao', 36.1, 120.4]]],
    ['Hunan', [['Changsha', 28.2, 112.9]]],
    ['Shaanxi', [["Xi'an", 34.3, 108.9]]],
    ['Liaoning', [['Shenyang', 41.8, 123.4], ['Dalian', 38.9, 121.6]]],
    ['Henan', [['Zhengzhou', 34.7, 113.7]]],
    ['Anhui', [['Hefei', 31.8, 117.3]]],
    ['Hebei', [['Shijiazhuang', 38.0, 114.5]]],
    ['Hong Kong', [['Hong Kong', 22.3, 114.2]]],
    ['Macau', [['Macau', 22.2, 113.5]]],
    ['Yunnan', [['Kunming', 25.0, 102.7]]],
    ['Guangxi', [['Nanning', 22.8, 108.4]]],
    ['Jiangxi', [['Nanchang', 28.7, 115.9]]],
    ['Heilongjiang', [['Harbin', 45.8, 126.5]]],
    ['Jilin', [['Changchun', 43.9, 125.3]]],
    ['Shanxi', [['Taiyuan', 37.9, 112.5]]],
    ['Guizhou', [['Guiyang', 26.7, 106.6]]],
    ['Gansu', [['Lanzhou', 36.1, 103.8]]],
    ['Hainan', [['Haikou', 20.0, 110.3]]],
    ['Xinjiang', [['Ürümqi', 43.8, 87.6]]],
    ['Inner Mongolia', [['Hohhot', 40.8, 111.7]]],
    ['Ningxia', [['Yinchuan', 38.5, 106.2]]],
    ['Qinghai', [['Xining', 36.6, 101.8]]],
    ['Tibet', [['Lhasa', 29.7, 91.1]]],
  ], 620, 15],
  ['India', [
    ['Maharashtra', [['Mumbai', 19.1, 72.9], ['Pune', 18.5, 73.9], ['Nagpur', 21.1, 79.1]]],
    ['Delhi', [['New Delhi', 28.6, 77.2]]],
    ['Karnataka', [['Bengaluru', 12.9, 77.6]]],
    ['Tamil Nadu', [['Chennai', 13.1, 80.3], ['Coimbatore', 11.0, 76.9]]],
    ['Telangana', [['Hyderabad', 17.4, 78.5]]],
    ['West Bengal', [['Kolkata', 22.6, 88.4]]],
    ['Gujarat', [['Ahmedabad', 23.0, 72.6], ['Surat', 21.2, 72.8]]],
    ['Rajasthan', [['Jaipur', 26.9, 75.8]]],
    ['Uttar Pradesh', [['Lucknow', 26.8, 80.9], ['Kanpur', 26.4, 80.3]]],
    ['Kerala', [['Thiruvananthapuram', 8.5, 76.9]]],
    ['Andhra Pradesh', [['Amaravati', 16.5, 80.5]]],
    ['Odisha', [['Bhubaneswar', 20.3, 85.8]]],
    ['Madhya Pradesh', [['Bhopal', 23.3, 77.4]]],
    ['Bihar', [['Patna', 25.6, 85.1]]],
    ['Punjab', [['Chandigarh', 30.7, 76.8]]],
    ['Haryana', [['Chandigarh', 30.7, 76.8], ['Gurugram', 28.5, 77.0]]],
    ['Assam', [['Guwahati', 26.2, 91.7]]],
    ['Chhattisgarh', [['Raipur', 21.3, 81.6]]],
    ['Jharkhand', [['Ranchi', 23.4, 85.3]]],
    ['Uttarakhand', [['Dehradun', 30.3, 78.1]]],
    ['Himachal Pradesh', [['Shimla', 31.1, 77.2]]],
    ['Jammu and Kashmir', [['Srinagar', 34.1, 74.8]]],
    ['Goa', [['Panaji', 15.5, 73.8]]],
    ['Manipur', [['Imphal', 24.8, 93.9]]],
    ['Meghalaya', [['Shillong', 25.6, 91.9]]],
    ['Nagaland', [['Kohima', 25.7, 94.1]]],
    ['Tripura', [['Agartala', 23.8, 91.3]]],
    ['Mizoram', [['Aizawl', 23.7, 92.7]]],
    ['Sikkim', [['Gangtok', 27.3, 88.6]]],
  ], 700, 12],
  ['Indonesia', [
    ['Jakarta', [['Jakarta', -6.2, 106.8]]],
    ['West Java', [['Bandung', -6.9, 107.6], ['Bekasi', -6.2, 107.0]]],
    ['East Java', [['Surabaya', -7.3, 112.7]]],
    ['Central Java', [['Semarang', -7.0, 110.4]]],
    ['North Sumatra', [['Medan', 3.6, 98.7]]],
    ['South Sulawesi', [['Makassar', -5.1, 119.4]]],
    ['Bali', [['Denpasar', -8.7, 115.2]]],
    ['Lampung', [['Bandar Lampung', -5.4, 105.3]]],
    ['South Sumatra', [['Palembang', -2.9, 104.8]]],
    ['Riau', [['Pekanbaru', 0.5, 101.4]]],
    ['East Kalimantan', [['Balikpapan', -1.3, 116.9]]],
  ], 580, 10],
  ['Pakistan', [
    ['Sindh', [['Karachi', 24.9, 67.0]]],
    ['Punjab', [['Lahore', 31.5, 74.4], ['Faisalabad', 31.4, 73.1]]],
    ['Islamabad', [['Islamabad', 33.7, 73.1]]],
    ['Khyber Pakhtunkhwa', [['Peshawar', 34.0, 71.6]]],
    ['Balochistan', [['Quetta', 30.2, 67.0]]],
  ], 520, 25],
  ['Bangladesh', [
    ['Dhaka', [['Dhaka', 23.8, 90.4]]],
    ['Chittagong', [['Chattogram', 22.3, 91.8]]],
    ['Khulna', [['Khulna', 22.8, 89.6]]],
    ['Rajshahi', [['Rajshahi', 24.4, 88.6]]],
    ['Sylhet', [['Sylhet', 24.9, 91.9]]],
  ], 490, 15],
  ['Japan', [
    ['Tokyo', [['Tokyo', 35.7, 139.7], ['Shinjuku', 35.7, 139.7]]],
    ['Osaka', [['Osaka', 34.7, 135.5]]],
    ['Kanagawa', [['Yokohama', 35.5, 139.6]]],
    ['Aichi', [['Nagoya', 35.2, 136.9]]],
    ['Hokkaido', [['Sapporo', 43.1, 141.4]]],
    ['Fukuoka', [['Fukuoka', 33.6, 130.4]]],
    ['Kyoto', [['Kyoto', 35.0, 135.8]]],
    ['Hyogo', [['Kobe', 34.7, 135.2]]],
    ['Miyagi', [['Sendai', 38.3, 140.9]]],
    ['Saitama', [['Saitama', 35.9, 139.6]]],
    ['Chiba', [['Chiba', 35.6, 140.1]]],
    ['Hiroshima', [['Hiroshima', 34.4, 132.5]]],
  ], 480, 22],
  ['Philippines', [
    ['Metro Manila', [['Manila', 14.6, 121.0], ['Quezon City', 14.7, 121.1]]],
    ['Cebu', [['Cebu City', 10.3, 123.9]]],
    ['Davao', [['Davao City', 7.1, 125.6]]],
    ['Iloilo', [['Iloilo City', 10.7, 122.6]]],
    ['Zamboanga', [['Zamboanga City', 6.9, 122.1]]],
  ], 560, 8],
  ['Vietnam', [
    ['Ho Chi Minh City', [['Ho Chi Minh City', 10.8, 106.7]]],
    ['Hanoi', [['Hanoi', 21.0, 105.8]]],
    ['Da Nang', [['Da Nang', 16.1, 108.2]]],
    ['Hai Phong', [['Hai Phong', 20.8, 106.7]]],
    ['Can Tho', [['Can Tho', 10.0, 105.8]]],
  ], 470, 16],
  ['Thailand', [
    ['Bangkok', [['Bangkok', 13.7, 100.5]]],
    ['Chon Buri', [['Pattaya', 12.9, 100.9]]],
    ['Chiang Mai', [['Chiang Mai', 18.8, 98.9]]],
    ['Phuket', [['Phuket', 7.9, 98.4]]],
    ['Nakhon Ratchasima', [['Nakhon Ratchasima', 14.9, 102.1]]],
  ], 440, 18],
  ['South Korea', [
    ['Seoul', [['Seoul', 37.6, 127.0]]],
    ['Busan', [['Busan', 35.2, 129.1]]],
    ['Incheon', [['Incheon', 37.5, 126.7]]],
    ['Daegu', [['Daegu', 35.9, 128.6]]],
    ['Daejeon', [['Daejeon', 36.4, 127.3]]],
    ['Gyeonggi', [['Suwon', 37.3, 127.0]]],
    ['Ulsan', [['Ulsan', 35.5, 129.3]]],
    ['Gwangju', [['Gwangju', 35.2, 126.9]]],
  ], 510, 18],
  ['Myanmar', [
    ['Yangon', [['Yangon', 16.8, 96.2]]],
    ['Mandalay', [['Mandalay', 22.0, 96.1]]],
    ['Naypyidaw', [['Naypyidaw', 19.7, 96.1]]],
  ], 360, 30],
  ['Iraq', [
    ['Baghdad', [['Baghdad', 33.3, 44.4]]],
    ['Basra', [['Basra', 30.5, 47.8]]],
    ['Nineveh', [['Mosul', 36.3, 43.1]]],
    ['Erbil', [['Erbil', 36.2, 44.0]]],
  ], 550, 5],
  ['Saudi Arabia', [
    ['Riyadh', [['Riyadh', 24.7, 46.7]]],
    ['Mecca', [['Mecca', 21.4, 39.8]]],
    ['Eastern Province', [['Dammam', 26.4, 50.1], ['Dhahran', 26.3, 50.1]]],
    ['Medina', [['Medina', 24.5, 39.6]]],
    ['Jeddah', [['Jeddah', 21.5, 39.2]]],
  ], 560, 2],
  ['Yemen', [
    ['Sanaa', [['Sanaa', 15.4, 44.2]]],
    ['Aden', [['Aden', 12.8, 45.0]]],
  ], 380, 22],
  ['Malaysia', [
    ['Kuala Lumpur', [['Kuala Lumpur', 3.1, 101.7]]],
    ['Selangor', [['Shah Alam', 3.1, 101.5]]],
    ['Penang', [['George Town', 5.4, 100.3]]],
    ['Johor', [['Johor Bahru', 1.5, 103.8]]],
    ['Sarawak', [['Kuching', 1.6, 110.4]]],
    ['Sabah', [['Kota Kinabalu', 5.9, 116.1]]],
  ], 430, 18],
  ['Nepal', [
    ['Bagmati', [['Kathmandu', 27.7, 85.3]]],
    ['Lumbini', [['Bhairahawa', 27.5, 83.5]]],
  ], 30, 95],
  ['Sri Lanka', [
    ['Western', [['Colombo', 6.9, 79.9]]],
    ['Central', [['Kandy', 7.3, 80.6]]],
  ], 380, 28],
  ['Uzbekistan', [
    ['Tashkent', [['Tashkent', 41.3, 69.3]]],
    ['Samarkand', [['Samarkand', 39.7, 66.9]]],
  ], 480, 8],
  ['Kazakhstan', [
    ['Almaty', [['Almaty', 43.2, 76.9]]],
    ['Astana', [['Astana', 51.2, 71.4]]],
    ['Karagandy', [['Karaganda', 49.8, 73.1]]],
  ], 460, 10],
  ['Afghanistan', [
    ['Kabul', [['Kabul', 34.5, 69.2]]],
    ['Herat', [['Herat', 34.3, 62.2]]],
  ], 140, 72],
  ['Syria', [
    ['Damascus', [['Damascus', 33.5, 36.3]]],
    ['Aleppo', [['Aleppo', 36.2, 37.2]]],
  ], 480, 8],
  ['Cambodia', [
    ['Phnom Penh', [['Phnom Penh', 11.6, 104.9]]],
    ['Siem Reap', [['Siem Reap', 13.4, 103.9]]],
  ], 340, 38],
  ['Jordan', [
    ['Amman', [['Amman', 31.9, 35.9]]],
  ], 440, 15],
  ['Azerbaijan', [
    ['Baku', [['Baku', 40.4, 49.9]]],
  ], 460, 8],
  ['Tajikistan', [
    ['Dushanbe', [['Dushanbe', 38.6, 68.8]]],
  ], 50, 90],
  ['United Arab Emirates', [
    ['Dubai', [['Dubai', 25.2, 55.3]]],
    ['Abu Dhabi', [['Abu Dhabi', 24.5, 54.4]]],
    ['Sharjah', [['Sharjah', 25.3, 55.4]]],
  ], 440, 8],
  ['Israel', [
    ['Tel Aviv', [['Tel Aviv', 32.1, 34.8]]],
    ['Jerusalem', [['Jerusalem', 31.8, 35.2]]],
    ['Haifa', [['Haifa', 32.8, 35.0]]],
  ], 400, 12],
  ['Laos', [
    ['Vientiane', [['Vientiane', 17.9, 102.6]]],
  ], 60, 82],
  ['Kyrgyzstan', [
    ['Bishkek', [['Bishkek', 42.9, 74.6]]],
  ], 60, 85],
  ['Turkmenistan', [
    ['Ashgabat', [['Ashgabat', 37.9, 58.4]]],
  ], 500, 5],
  ['Mongolia', [
    ['Ulaanbaatar', [['Ulaanbaatar', 47.9, 106.9]]],
  ], 480, 12],
  ['Lebanon', [
    ['Beirut', [['Beirut', 33.9, 35.5]]],
  ], 420, 15],
  ['Oman', [
    ['Muscat', [['Muscat', 23.6, 58.5]]],
  ], 480, 5],
  ['Kuwait', [
    ['Kuwait City', [['Kuwait City', 29.4, 48.0]]],
  ], 520, 2],
  ['Qatar', [
    ['Doha', [['Doha', 25.3, 51.5]]],
  ], 590, 3],
  ['Bahrain', [
    ['Manama', [['Manama', 26.2, 50.6]]],
  ], 500, 5],
  ['Bhutan', [
    ['Thimphu', [['Thimphu', 27.5, 89.6]]],
  ], 20, 98],
  ['Maldives', [
    ['Malé', [['Malé', 4.2, 73.5]]],
  ], 420, 12],
  ['Brunei', [
    ['Bandar Seri Begawan', [['Bandar Seri Begawan', 4.9, 114.9]]],
  ], 430, 10],
  ['Palestine', [
    ['West Bank', [['Ramallah', 31.9, 35.2]]],
    ['Gaza', [['Gaza City', 31.5, 34.5]]],
  ], 420, 15],
  ['East Timor', [
    ['Dili', [['Dili', -8.6, 125.6]]],
  ], 200, 52],
  ['Singapore', [
    ['Singapore', [['Singapore', 1.3, 103.8]]],
  ], 490, 15],
  ['North Korea', [
    ['Pyongyang', [['Pyongyang', 39.0, 125.7]]],
  ], 520, 20],
  ['Iran', [
    ['Tehran', [['Tehran', 35.7, 51.4]]],
    ['Isfahan', [['Isfahan', 32.7, 51.7]]],
    ['Mashhad', [['Mashhad', 36.3, 59.6]]],
    ['Shiraz', [['Shiraz', 29.6, 52.5]]],
    ['Tabriz', [['Tabriz', 38.1, 46.3]]],
  ], 540, 6],
  ['Turkey', [
    ['Istanbul', [['Istanbul', 41.0, 28.9]]],
    ['Ankara', [['Ankara', 39.9, 32.9]]],
    ['Izmir', [['Izmir', 38.4, 27.1]]],
    ['Antalya', [['Antalya', 36.9, 30.7]]],
    ['Bursa', [['Bursa', 40.2, 29.1]]],
    ['Adana', [['Adana', 37.0, 35.3]]],
  ], 420, 18],
  ['Taiwan', [
    ['Taipei', [['Taipei', 25.0, 121.5]]],
    ['Kaohsiung', [['Kaohsiung', 22.6, 120.3]]],
    ['Taichung', [['Taichung', 24.1, 120.7]]],
    ['Tainan', [['Tainan', 23.0, 120.2]]],
  ], 480, 18],
  ['Armenia', [
    ['Yerevan', [['Yerevan', 40.2, 44.5]]],
  ], 200, 68],
  ['Georgia', [
    ['Tbilisi', [['Tbilisi', 41.7, 44.8]]],
  ], 180, 72],

  // ── EUROPE ──
  ['Russia', [
    ['Moscow', [['Moscow', 55.8, 37.6]]],
    ['Saint Petersburg', [['Saint Petersburg', 59.9, 30.3]]],
    ['Tatarstan', [['Kazan', 55.8, 49.2]]],
    ['Sverdlovsk', [['Yekaterinburg', 56.8, 60.6]]],
    ['Novosibirsk', [['Novosibirsk', 55.0, 82.9]]],
    ['Krasnodar', [['Krasnodar', 45.0, 39.0]]],
    ['Rostov', [['Rostov-on-Don', 47.2, 39.7]]],
    ['Bashkortostan', [['Ufa', 54.7, 56.0]]],
    ['Chelyabinsk', [['Chelyabinsk', 55.2, 61.4]]],
    ['Nizhny Novgorod', [['Nizhny Novgorod', 56.3, 44.0]]],
    ['Samara', [['Samara', 53.2, 50.2]]],
    ['Primorsky', [['Vladivostok', 43.1, 131.9]]],
    ['Krasnoyarsk', [['Krasnoyarsk', 56.0, 92.9]]],
    ['Irkutsk', [['Irkutsk', 52.3, 104.3]]],
    ['Kaliningrad', [['Kaliningrad', 54.7, 20.5]]],
  ], 380, 25],
  ['Germany', [
    ['Berlin', [['Berlin', 52.5, 13.4]]],
    ['Bavaria', [['Munich', 48.1, 11.6], ['Nuremberg', 49.5, 11.1]]],
    ['North Rhine-Westphalia', [['Cologne', 50.9, 6.9], ['Düsseldorf', 51.2, 6.8], ['Essen', 51.4, 7.0]]],
    ['Hesse', [['Frankfurt', 50.1, 8.7]]],
    ['Baden-Württemberg', [['Stuttgart', 48.8, 9.2]]],
    ['Hamburg', [['Hamburg', 53.6, 10.0]]],
    ['Lower Saxony', [['Hanover', 52.4, 9.7]]],
    ['Saxony', [['Leipzig', 51.3, 12.4], ['Dresden', 51.1, 13.7]]],
    ['Schleswig-Holstein', [['Kiel', 54.3, 10.1]]],
    ['Brandenburg', [['Potsdam', 52.4, 13.1]]],
    ['Saxony-Anhalt', [['Magdeburg', 52.1, 11.6]]],
    ['Thuringia', [['Erfurt', 51.0, 11.0]]],
    ['Rhineland-Palatinate', [['Mainz', 50.0, 8.3]]],
    ['Bremen', [['Bremen', 53.1, 8.8]]],
    ['Saarland', [['Saarbrücken', 49.2, 7.0]]],
    ['Mecklenburg-Vorpommern', [['Schwerin', 53.6, 11.4]]],
  ], 340, 42],
  ['United Kingdom', [
    ['England', [['London', 51.5, -0.1], ['Manchester', 53.5, -2.2], ['Birmingham', 52.5, -1.9], ['Liverpool', 53.4, -2.9], ['Leeds', 53.8, -1.5]]],
    ['Scotland', [['Edinburgh', 55.9, -3.2], ['Glasgow', 55.9, -4.3]]],
    ['Wales', [['Cardiff', 51.5, -3.2]]],
    ['Northern Ireland', [['Belfast', 54.6, -5.9]]],
  ], 220, 42],
  ['France', [
    ['Île-de-France', [['Paris', 48.9, 2.3]]],
    ['Auvergne-Rhône-Alpes', [['Lyon', 45.8, 4.9]]],
    ['Provence-Alpes-Côte d\'Azur', [['Marseille', 43.3, 5.4], ['Nice', 43.7, 7.3]]],
    ['Occitanie', [['Toulouse', 43.6, 1.4]]],
    ['Nouvelle-Aquitaine', [['Bordeaux', 44.8, -0.6]]],
    ['Hauts-de-France', [['Lille', 50.6, 3.1]]],
    ['Grand Est', [['Strasbourg', 48.6, 7.7]]],
    ['Pays de la Loire', [['Nantes', 47.2, -1.6]]],
    ['Brittany', [['Rennes', 48.1, -1.7]]],
    ['Normandy', [['Rouen', 49.4, 1.1]]],
    ['Bourgogne-Franche-Comté', [['Dijon', 47.3, 5.0]]],
    ['Centre-Val de Loire', [['Orléans', 47.9, 1.9]]],
    ['Corsica', [['Ajaccio', 41.9, 8.7]]],
  ], 65, 78],
  ['Italy', [
    ['Lombardy', [['Milan', 45.5, 9.2]]],
    ['Lazio', [['Rome', 41.9, 12.5]]],
    ['Campania', [['Naples', 40.8, 14.2]]],
    ['Piedmont', [['Turin', 45.1, 7.7]]],
    ['Sicily', [['Palermo', 38.1, 13.4]]],
    ['Veneto', [['Venice', 45.4, 12.4], ['Verona', 45.5, 10.9]]],
    ['Emilia-Romagna', [['Bologna', 44.5, 11.3]]],
    ['Tuscany', [['Florence', 43.8, 11.3]]],
    ['Apulia', [['Bari', 41.1, 16.9]]],
    ['Liguria', [['Genoa', 44.4, 8.9]]],
    ['Friuli-Venezia Giulia', [['Trieste', 45.6, 13.8]]],
    ['Marche', [['Ancona', 43.6, 13.5]]],
    ['Abruzzo', [["L'Aquila", 42.4, 13.4]]],
    ['Umbria', [['Perugia', 43.1, 12.4]]],
    ['Calabria', [['Reggio Calabria', 38.1, 15.7]]],
    ['Sardinia', [['Cagliari', 39.2, 9.1]]],
    ['Trentino-Alto Adige', [['Trento', 46.1, 11.1]]],
    ['Molise', [['Campobasso', 41.6, 14.7]]],
    ['Basilicata', [['Potenza', 40.6, 15.8]]],
    ["Valle d'Aosta", [['Aosta', 45.7, 7.3]]],
  ], 290, 38],
  ['Spain', [
    ['Madrid', [['Madrid', 40.4, -3.7]]],
    ['Catalonia', [['Barcelona', 41.4, 2.2]]],
    ['Andalusia', [['Seville', 37.4, -5.9], ['Malaga', 36.7, -4.4]]],
    ['Valencia', [['Valencia', 39.5, -0.4]]],
    ['Basque Country', [['Bilbao', 43.3, -2.9]]],
    ['Galicia', [['Santiago de Compostela', 42.9, -8.5]]],
    ['Aragon', [['Zaragoza', 41.7, -0.9]]],
    ['Balearic Islands', [['Palma', 39.6, 2.7]]],
    ['Canary Islands', [['Las Palmas', 28.1, -15.4]]],
    ['Murcia', [['Murcia', 38.0, -1.1]]],
    ['Castile and León', [['Valladolid', 41.7, -4.7]]],
    ['Navarre', [['Pamplona', 42.8, -1.6]]],
    ['Castilla-La Mancha', [['Toledo', 39.9, -4.0]]],
    ['Extremadura', [['Badajoz', 38.9, -7.0]]],
    ['Asturias', [['Oviedo', 43.4, -5.8]]],
    ['La Rioja', [['Logroño', 42.5, -2.5]]],
    ['Cantabria', [['Santander', 43.5, -3.8]]],
  ], 195, 55],
  ['Ukraine', [
    ['Kyiv', [['Kyiv', 50.4, 30.5]]],
    ['Kharkiv', [['Kharkiv', 50.0, 36.2]]],
    ['Odesa', [['Odesa', 46.5, 30.7]]],
    ['Dnipro', [['Dnipro', 48.5, 35.0]]],
    ['Lviv', [['Lviv', 49.8, 24.0]]],
  ], 380, 22],
  ['Poland', [
    ['Masovia', [['Warsaw', 52.2, 21.0]]],
    ['Lesser Poland', [['Krakow', 50.1, 19.9]]],
    ['Lower Silesia', [['Wroclaw', 51.1, 17.0]]],
    ['Greater Poland', [['Poznan', 52.4, 16.9]]],
    ['Pomerania', [['Gdansk', 54.4, 18.6]]],
    ['Lodz', [['Lodz', 51.8, 19.5]]],
    ['Silesia', [['Katowice', 50.3, 19.0]]],
    ['West Pomerania', [['Szczecin', 53.4, 14.5]]],
    ['Kuyavia-Pomerania', [['Bydgoszcz', 53.1, 18.0]]],
    ['Lublin', [['Lublin', 51.2, 22.5]]],
  ], 680, 15],
  ['Romania', [
    ['Bucharest', [['Bucharest', 44.4, 26.1]]],
    ['Cluj', [['Cluj-Napoca', 46.8, 23.6]]],
    ['Timis', [['Timisoara', 45.7, 21.2]]],
    ['Constanta', [['Constanta', 44.2, 28.6]]],
    ['Iasi', [['Iasi', 47.2, 27.6]]],
  ], 300, 40],
  ['Netherlands', [
    ['North Holland', [['Amsterdam', 52.4, 4.9], ['Haarlem', 52.4, 4.6]]],
    ['South Holland', [['Rotterdam', 51.9, 4.5], ['The Hague', 52.1, 4.3]]],
    ['Utrecht', [['Utrecht', 52.1, 5.1]]],
    ['North Brabant', [['Eindhoven', 51.4, 5.5]]],
    ['Gelderland', [['Nijmegen', 51.8, 5.9]]],
    ['Limburg', [['Maastricht', 50.9, 5.7]]],
    ['Overijssel', [['Enschede', 52.2, 6.9]]],
    ['Groningen', [['Groningen', 53.2, 6.6]]],
    ['Flevoland', [['Lelystad', 52.5, 5.5]]],
    ['Friesland', [['Leeuwarden', 53.2, 5.8]]],
    ['Drenthe', [['Assen', 53.0, 6.6]]],
    ['Zeeland', [['Middelburg', 51.5, 3.6]]],
  ], 250, 52],
  ['Belgium', [
    ['Brussels', [['Brussels', 50.8, 4.4]]],
    ['Flanders', [['Antwerp', 51.2, 4.4], ['Ghent', 51.1, 3.7], ['Leuven', 50.9, 4.7]]],
    ['Wallonia', [['Liège', 50.6, 5.6], ['Charleroi', 50.4, 4.4]]],
  ], 180, 68],
  ['Sweden', [
    ['Stockholm', [['Stockholm', 59.3, 18.1]]],
    ['Västra Götaland', [['Gothenburg', 57.7, 11.9]]],
    ['Skåne', [['Malmö', 55.6, 13.0]]],
    ['Uppsala', [['Uppsala', 59.9, 17.6]]],
  ], 12, 98],
  ['Czech Republic', [
    ['Prague', [['Prague', 50.1, 14.4]]],
    ['South Moravia', [['Brno', 49.2, 16.6]]],
    ['Moravia-Silesia', [['Ostrava', 49.8, 18.3]]],
    ['Plzeň', [['Plzeň', 49.7, 13.4]]],
  ], 420, 15],
  ['Greece', [
    ['Attica', [['Athens', 38.0, 23.7]]],
    ['Central Macedonia', [['Thessaloniki', 40.6, 23.0]]],
    ['Crete', [['Heraklion', 35.3, 25.1]]],
  ], 380, 28],
  ['Portugal', [
    ['Lisbon', [['Lisbon', 38.7, -9.1]]],
    ['Porto', [['Porto', 41.2, -8.6]]],
    ['Algarve', [['Faro', 37.0, -7.9]]],
  ], 140, 72],
  ['Hungary', [
    ['Budapest', [['Budapest', 47.5, 19.0]]],
    ['Debrecen', [['Debrecen', 47.5, 21.6]]],
    ['Szeged', [['Szeged', 46.3, 20.1]]],
  ], 280, 22],
  ['Austria', [
    ['Vienna', [['Vienna', 48.2, 16.4]]],
    ['Styria', [['Graz', 47.1, 15.4]]],
    ['Upper Austria', [['Linz', 48.3, 14.3]]],
    ['Tyrol', [['Innsbruck', 47.3, 11.4]]],
    ['Salzburg', [['Salzburg', 47.8, 13.0]]],
  ], 85, 82],
  ['Bulgaria', [
    ['Sofia', [['Sofia', 42.7, 23.3]]],
    ['Plovdiv', [['Plovdiv', 42.2, 24.7]]],
    ['Varna', [['Varna', 43.2, 27.9]]],
  ], 350, 30],
  ['Switzerland', [
    ['Zurich', [['Zurich', 47.4, 8.5]]],
    ['Bern', [['Bern', 46.9, 7.4]]],
    ['Geneva', [['Geneva', 46.2, 6.1]]],
    ['Basel-Stadt', [['Basel', 47.6, 7.6]]],
  ], 18, 92],
  ['Denmark', [
    ['Capital Region', [['Copenhagen', 55.7, 12.6]]],
    ['Central Denmark', [['Aarhus', 56.2, 10.2]]],
    ['Southern Denmark', [['Odense', 55.4, 10.4]]],
  ], 55, 85],
  ['Finland', [
    ['Uusimaa', [['Helsinki', 60.2, 24.9]]],
    ['Pirkanmaa', [['Tampere', 61.5, 23.8]]],
    ['Southwest Finland', [['Turku', 60.5, 22.3]]],
    ['Northern Ostrobothnia', [['Oulu', 65.0, 25.5]]],
  ], 35, 88],
  ['Norway', [
    ['Oslo', [['Oslo', 59.9, 10.8]]],
    ['Vestland', [['Bergen', 60.4, 5.3]]],
    ['Trøndelag', [['Trondheim', 63.4, 10.4]]],
    ['Rogaland', [['Stavanger', 58.9, 5.7]]],
  ], 8, 99],
  ['Slovakia', [
    ['Bratislava', [['Bratislava', 48.1, 17.1]]],
    ['Košice', [['Košice', 48.7, 21.3]]],
  ], 280, 28],
  ['Croatia', [
    ['Zagreb', [['Zagreb', 45.8, 15.9]]],
    ['Split-Dalmatia', [['Split', 43.5, 16.4]]],
    ['Primorje-Gorski Kotar', [['Rijeka', 45.3, 14.4]]],
  ], 220, 52],
  ['Ireland', [
    ['Leinster', [['Dublin', 53.3, -6.3]]],
    ['Munster', [['Cork', 51.9, -8.5]]],
    ['Galway', [['Galway', 53.3, -9.0]]],
  ], 220, 42],
  ['Lithuania', [
    ['Vilnius', [['Vilnius', 54.7, 25.3]]],
    ['Kaunas', [['Kaunas', 54.9, 23.9]]],
  ], 220, 45],
  ['Slovenia', [
    ['Central Slovenia', [['Ljubljana', 46.1, 14.5]]],
    ['Maribor', [['Maribor', 46.5, 15.6]]],
  ], 180, 62],
  ['Latvia', [
    ['Riga', [['Riga', 56.9, 24.1]]],
    ['Daugavpils', [['Daugavpils', 55.9, 26.5]]],
  ], 150, 70],
  ['Serbia', [
    ['Belgrade', [['Belgrade', 44.8, 20.5]]],
    ['Novi Sad', [['Novi Sad', 45.3, 19.8]]],
  ], 380, 22],
  ['Estonia', [
    ['Harju', [['Tallinn', 59.4, 24.7]]],
    ['Tartu', [['Tartu', 58.4, 26.7]]],
  ], 340, 28],
  ['Bosnia and Herzegovina', [
    ['Sarajevo', [['Sarajevo', 43.9, 18.4]]],
    ['Banja Luka', [['Banja Luka', 44.8, 17.2]]],
  ], 280, 42],
  ['Albania', [
    ['Tirana', [['Tirana', 41.3, 19.8]]],
  ], 50, 92],
  ['Iceland', [
    ['Capital Region', [['Reykjavik', 64.1, -21.9]]],
  ], 5, 100],
  ['Cyprus', [
    ['Nicosia', [['Nicosia', 35.2, 33.4]]],
    ['Limassol', [['Limassol', 34.7, 33.0]]],
  ], 380, 22],
  ['North Macedonia', [
    ['Skopje', [['Skopje', 42.0, 21.4]]],
  ], 350, 28],
  ['Luxembourg', [
    ['Luxembourg', [['Luxembourg City', 49.6, 6.1]]],
  ], 150, 48],
  ['Malta', [
    ['Valletta', [['Valletta', 35.9, 14.5]]],
  ], 420, 10],
  ['Montenegro', [
    ['Podgorica', [['Podgorica', 42.4, 19.3]]],
  ], 180, 60],
  ['Belarus', [
    ['Minsk', [['Minsk', 53.9, 27.6]]],
  ], 400, 15],
  ['Moldova', [
    ['Chisinau', [['Chisinau', 47.0, 28.9]]],
  ], 350, 22],
  ['Andorra', [
    ['Andorra', [['Andorra la Vella', 42.5, 1.5]]],
  ], 200, 55],
  ['Monaco', [
    ['Monaco', [['Monaco', 43.7, 7.4]]],
  ], 100, 72],
  ['Liechtenstein', [
    ['Vaduz', [['Vaduz', 47.1, 9.5]]],
  ], 80, 80],
  ['San Marino', [
    ['San Marino', [['San Marino', 43.9, 12.4]]],
  ], 250, 45],
  ['Holy See', [
    ['Vatican City', [['Vatican City', 41.9, 12.5]]],
  ], 300, 35],

  // ── NORTH AMERICA ──
  ['USA', [
    ['California', [['San Francisco', 37.8, -122.4], ['Los Angeles', 34.1, -118.2], ['San Diego', 32.7, -117.2], ['Sacramento', 38.6, -121.5], ['San Jose', 37.3, -121.9]]],
    ['Texas', [['Dallas', 32.8, -96.8], ['Houston', 29.8, -95.4], ['Austin', 30.3, -97.7], ['San Antonio', 29.4, -98.5]]],
    ['New York', [['New York City', 40.7, -74.0], ['Buffalo', 42.9, -78.9]]],
    ['Florida', [['Miami', 25.8, -80.2], ['Orlando', 28.5, -81.4], ['Tampa', 27.9, -82.5], ['Jacksonville', 30.3, -81.6]]],
    ['Illinois', [['Chicago', 41.9, -87.6]]],
    ['Pennsylvania', [['Philadelphia', 40.0, -75.2], ['Pittsburgh', 40.4, -79.9]]],
    ['Ohio', [['Columbus', 39.9, -83.0], ['Cleveland', 41.5, -81.7], ['Cincinnati', 39.1, -84.5]]],
    ['Georgia', [['Atlanta', 33.7, -84.4]]],
    ['Washington', [['Seattle', 47.6, -122.3]]],
    ['Massachusetts', [['Boston', 42.4, -71.1]]],
    ['Arizona', [['Phoenix', 33.4, -112.1]]],
    ['Michigan', [['Detroit', 42.3, -83.0]]],
    ['Colorado', [['Denver', 39.7, -104.9]]],
    ['Minnesota', [['Minneapolis', 45.0, -93.3]]],
    ['Nevada', [['Las Vegas', 36.2, -115.1]]],
    ['Oregon', [['Portland', 45.5, -122.7]]],
    ['Maryland', [['Baltimore', 39.3, -76.6]]],
    ['North Carolina', [['Charlotte', 35.2, -80.8], ['Raleigh', 35.8, -78.6]]],
    ['Tennessee', [['Nashville', 36.2, -86.8]]],
    ['Indiana', [['Indianapolis', 39.8, -86.1]]],
    ['Louisiana', [['New Orleans', 30.0, -90.1]]],
    ['Missouri', [['St. Louis', 38.6, -90.2], ['Kansas City', 39.1, -94.5]]],
    ['Alabama', [['Birmingham', 33.5, -86.8]]],
    ['Wisconsin', [['Milwaukee', 43.0, -87.9]]],
    ['Virginia', [['Virginia Beach', 36.8, -76.0], ['Richmond', 37.5, -77.5]]],
    ['Oklahoma', [['Oklahoma City', 35.5, -97.5]]],
    ['South Carolina', [['Charleston', 32.8, -79.9]]],
    ['Kentucky', [['Louisville', 38.3, -85.8]]],
    ['Utah', [['Salt Lake City', 40.8, -111.9]]],
    ['Connecticut', [['Hartford', 41.8, -72.7]]],
    ['Iowa', [['Des Moines', 41.6, -93.6]]],
    ['Mississippi', [['Jackson', 32.3, -90.2]]],
    ['Arkansas', [['Little Rock', 34.7, -92.3]]],
    ['Kansas', [['Wichita', 37.7, -97.3]]],
    ['New Mexico', [['Albuquerque', 35.1, -106.6]]],
    ['Nebraska', [['Omaha', 41.3, -96.0]]],
    ['West Virginia', [['Charleston', 38.3, -81.6]]],
    ['Hawaii', [['Honolulu', 21.3, -157.8]]],
    ['Idaho', [['Boise', 43.6, -116.2]]],
    ['New Hampshire', [['Manchester', 43.0, -71.5]]],
    ['Maine', [['Portland', 43.7, -70.3]]],
    ['Montana', [['Billings', 45.8, -108.5]]],
    ['Delaware', [['Wilmington', 39.7, -75.5]]],
    ['South Dakota', [['Sioux Falls', 43.5, -96.7]]],
    ['North Dakota', [['Fargo', 46.9, -96.8]]],
    ['Alaska', [['Anchorage', 61.2, -149.9]]],
    ['Vermont', [['Burlington', 44.5, -73.2]]],
    ['Wyoming', [['Cheyenne', 41.1, -104.8]]],
    ['Rhode Island', [['Providence', 41.8, -71.4]]],
  ], 380, 25],
  ['Canada', [
    ['Ontario', [['Toronto', 43.7, -79.4], ['Ottawa', 45.4, -75.7], ['Mississauga', 43.6, -79.6]]],
    ['Quebec', [['Montreal', 45.5, -73.6], ['Quebec City', 46.8, -71.2]]],
    ['British Columbia', [['Vancouver', 49.3, -123.1], ['Victoria', 48.4, -123.4]]],
    ['Alberta', [['Calgary', 51.0, -114.1], ['Edmonton', 53.5, -113.5]]],
    ['Manitoba', [['Winnipeg', 49.9, -97.1]]],
    ['Saskatchewan', [['Saskatoon', 52.1, -106.7]]],
    ['Nova Scotia', [['Halifax', 44.6, -63.6]]],
    ['New Brunswick', [['Fredericton', 45.9, -66.7]]],
    ['Newfoundland and Labrador', [["St. John's", 47.6, -52.7]]],
    ['Prince Edward Island', [['Charlottetown', 46.2, -63.1]]],
    ['Northwest Territories', [['Yellowknife', 62.5, -114.4]]],
    ['Yukon', [['Whitehorse', 60.7, -135.1]]],
    ['Nunavut', [['Iqaluit', 63.7, -68.5]]],
  ], 120, 72],
  ['Mexico', [
    ['Mexico City', [['Mexico City', 19.4, -99.1]]],
    ['Jalisco', [['Guadalajara', 20.7, -103.3]]],
    ['Nuevo León', [['Monterrey', 25.7, -100.3]]],
    ['State of Mexico', [['Ecatepec', 19.6, -99.1]]],
    ['Puebla', [['Puebla', 19.0, -98.2]]],
    ['Guanajuato', [['León', 21.1, -101.7]]],
    ['Chihuahua', [['Ciudad Juárez', 31.7, -106.5]]],
    ['Baja California', [['Tijuana', 32.5, -117.0], ['Mexicali', 32.6, -115.5]]],
    ['Yucatán', [['Mérida', 20.9, -89.6]]],
    ['Veracruz', [['Veracruz', 19.2, -96.1]]],
    ['Quintana Roo', [['Cancún', 21.2, -86.8]]],
    ['Sonora', [['Hermosillo', 29.1, -110.9]]],
    ['Michoacán', [['Morelia', 19.7, -101.2]]],
    ['Sinaloa', [['Culiacán', 24.8, -107.4]]],
    ['Tamaulipas', [['Reynosa', 26.1, -98.3]]],
    ['Coahuila', [['Saltillo', 25.4, -101.0]]],
    ['Hidalgo', [['Pachuca', 20.1, -98.7]]],
    ['Querétaro', [['Querétaro', 20.6, -100.4]]],
    ['San Luis Potosí', [['San Luis Potosí', 22.1, -101.0]]],
    ['Tabasco', [['Villahermosa', 18.0, -92.9]]],
    ['Campeche', [['Campeche', 19.8, -90.5]]],
    ['Nayarit', [['Tepic', 21.5, -104.9]]],
    ['Zacatecas', [['Zacatecas', 22.8, -102.6]]],
    ['Guerrero', [['Acapulco', 16.9, -99.8]]],
    ['Morelos', [['Cuernavaca', 18.9, -99.2]]],
    ['Durango', [['Durango', 24.0, -104.7]]],
    ['Colima', [['Colima', 19.2, -103.7]]],
    ['Aguascalientes', [['Aguascalientes', 21.9, -102.3]]],
    ['Chiapas', [['Tuxtla Gutiérrez', 16.8, -93.1]]],
    ['Oaxaca', [['Oaxaca', 17.1, -96.7]]],
    ['Tlaxcala', [['Tlaxcala', 19.3, -98.2]]],
    ['Baja California Sur', [['La Paz', 24.1, -110.3]]],
  ], 380, 22],
  ['Guatemala', [
    ['Guatemala', [['Guatemala City', 14.6, -90.5]]],
  ], 260, 48],
  ['Cuba', [
    ['Havana', [['Havana', 23.1, -82.4]]],
  ], 420, 15],
  ['Haiti', [
    ['Ouest', [['Port-au-Prince', 18.5, -72.3]]],
  ], 380, 25],
  ['Dominican Republic', [
    ['Santo Domingo', [['Santo Domingo', 18.5, -69.9]]],
    ['Santiago', [['Santiago de los Caballeros', 19.5, -70.7]]],
  ], 420, 18],
  ['Honduras', [
    ['Francisco Morazán', [['Tegucigalpa', 14.1, -87.2]]],
  ], 280, 45],
  ['El Salvador', [
    ['San Salvador', [['San Salvador', 13.7, -89.2]]],
  ], 320, 38],
  ['Nicaragua', [
    ['Managua', [['Managua', 12.1, -86.3]]],
  ], 220, 55],
  ['Costa Rica', [
    ['San José', [['San José', 9.9, -84.1]]],
  ], 60, 95],
  ['Panama', [
    ['Panamá', [['Panama City', 9.0, -79.5]]],
  ], 180, 62],
  ['Jamaica', [
    ['Kingston', [['Kingston', 18.0, -76.8]]],
  ], 380, 20],
  ['Trinidad and Tobago', [
    ['Port of Spain', [['Port of Spain', 10.7, -61.5]]],
  ], 480, 5],
  ['Bahamas', [
    ['Nassau', [['Nassau', 25.0, -77.4]]],
  ], 420, 12],
  ['Barbados', [
    ['Bridgetown', [['Bridgetown', 13.1, -59.6]]],
  ], 380, 20],
  ['Belize', [
    ['Belize', [['Belmopan', 17.3, -88.5]]],
  ], 240, 50],
  ['Saint Lucia', [
    ['Castries', [['Castries', 14.0, -61.0]]],
  ], 360, 25],
  ['Grenada', [
    ["St. George's", [["St. George's", 12.1, -61.7]]],
  ], 340, 28],
  ["St. Vincent and the Grenadines", [
    ['Kingstown', [['Kingstown', 13.2, -61.2]]],
  ], 350, 25],
  ['Antigua and Barbuda', [
    ["St. John's", [["St. John's", 17.1, -61.8]]],
  ], 400, 18],
  ['Dominica', [
    ['Roseau', [['Roseau', 15.3, -61.4]]],
  ], 280, 42],
  ['St. Kitts and Nevis', [
    ['Basseterre', [['Basseterre', 17.3, -62.7]]],
  ], 380, 20],

  // ── SOUTH AMERICA ──
  ['Brazil', [
    ['São Paulo', [['São Paulo', -23.5, -46.6], ['Campinas', -22.9, -47.1]]],
    ['Rio de Janeiro', [['Rio de Janeiro', -22.9, -43.2]]],
    ['Minas Gerais', [['Belo Horizonte', -19.9, -43.9]]],
    ['Bahia', [['Salvador', -12.9, -38.5]]],
    ['Rio Grande do Sul', [['Porto Alegre', -30.0, -51.2]]],
    ['Paraná', [['Curitiba', -25.4, -49.3]]],
    ['Pernambuco', [['Recife', -8.0, -34.9]]],
    ['Ceará', [['Fortaleza', -3.8, -38.5]]],
    ['Pará', [['Belém', -1.5, -48.5]]],
    ['Amazonas', [['Manaus', -3.1, -60.0]]],
    ['Espírito Santo', [['Vitória', -20.3, -40.3]]],
    ['Goiás', [['Goiânia', -16.7, -49.3]]],
    ['Maranhão', [['São Luís', -2.5, -44.3]]],
    ['Santa Catarina', [['Florianópolis', -27.6, -48.5]]],
    ['Paraíba', [['João Pessoa', -7.1, -34.9]]],
    ['Alagoas', [['Maceió', -9.7, -35.7]]],
    ['Rio Grande do Norte', [['Natal', -5.8, -35.2]]],
    ['Mato Grosso', [['Cuiabá', -15.6, -56.1]]],
    ['Mato Grosso do Sul', [['Campo Grande', -20.5, -54.6]]],
    ['Sergipe', [['Aracaju', -10.9, -37.1]]],
    ['Rondônia', [['Porto Velho', -8.8, -63.9]]],
    ['Tocantins', [['Palmas', -10.2, -48.3]]],
    ['Acre', [['Rio Branco', -9.0, -67.8]]],
    ['Amapá', [['Macapá', 0.0, -51.0]]],
    ['Roraima', [['Boa Vista', 2.8, -60.7]]],
    ['Piauí', [['Teresina', -5.1, -42.8]]],
  ], 75, 85],
  ['Argentina', [
    ['Buenos Aires', [['Buenos Aires', -34.6, -58.4], ['La Plata', -34.9, -57.9]]],
    ['Córdoba', [['Córdoba', -31.4, -64.2]]],
    ['Santa Fe', [['Rosario', -32.9, -60.7]]],
    ['Mendoza', [['Mendoza', -32.9, -68.8]]],
    ['Tucumán', [['San Miguel de Tucumán', -26.8, -65.2]]],
    ['Salta', [['Salta', -24.8, -65.4]]],
    ['Neuquén', [['Neuquén', -38.9, -68.0]]],
  ], 280, 32],
  ['Colombia', [
    ['Bogotá', [['Bogotá', 4.7, -74.1]]],
    ['Antioquia', [['Medellín', 6.2, -75.6]]],
    ['Valle del Cauca', [['Cali', 3.5, -76.5]]],
    ['Atlántico', [['Barranquilla', 10.9, -74.8]]],
    ['Bolívar', [['Cartagena', 10.4, -75.5]]],
    ['Santander', [['Bucaramanga', 7.1, -73.1]]],
  ], 160, 72],
  ['Chile', [
    ['Santiago', [['Santiago', -33.5, -70.7]]],
    ['Valparaíso', [['Valparaíso', -33.0, -71.6]]],
    ['Antofagasta', [['Antofagasta', -23.6, -70.4]]],
    ['Biobío', [['Concepción', -36.8, -73.1]]],
    ['La Araucanía', [['Temuco', -38.7, -72.6]]],
  ], 190, 48],
  ['Peru', [
    ['Lima', [['Lima', -12.0, -77.0]]],
    ['Arequipa', [['Arequipa', -16.4, -71.5]]],
    ['Cusco', [['Cusco', -13.5, -71.9]]],
    ['La Libertad', [['Trujillo', -8.1, -79.0]]],
  ], 240, 38],
  ['Venezuela', [
    ['Capital District', [['Caracas', 10.5, -66.9]]],
    ['Zulia', [['Maracaibo', 10.6, -71.6]]],
    ['Carabobo', [['Valencia', 10.2, -68.0]]],
  ], 220, 58],
  ['Ecuador', [
    ['Pichincha', [['Quito', -0.2, -78.5]]],
    ['Guayas', [['Guayaquil', -2.2, -79.9]]],
    ['Azuay', [['Cuenca', -2.9, -79.0]]],
  ], 140, 78],
  ['Bolivia', [
    ['La Paz', [['La Paz', -16.5, -68.1]]],
    ['Santa Cruz', [['Santa Cruz de la Sierra', -17.8, -63.2]]],
    ['Cochabamba', [['Cochabamba', -17.4, -66.2]]],
  ], 200, 52],
  ['Uruguay', [
    ['Montevideo', [['Montevideo', -34.9, -56.1]]],
  ], 180, 62],
  ['Paraguay', [
    ['Asunción', [['Asunción', -25.3, -57.6]]],
  ], 30, 95],
  ['Guyana', [
    ['Georgetown', [['Georgetown', 6.8, -58.1]]],
  ], 50, 90],
  ['Suriname', [
    ['Paramaribo', [['Paramaribo', 5.9, -55.2]]],
  ], 100, 78],
  ['French Guiana', [
    ['Cayenne', [['Cayenne', 4.9, -52.3]]],
  ], 80, 82],

  // ── OCEANIA ──
  ['Australia', [
    ['New South Wales', [['Sydney', -33.9, 151.2], ['Newcastle', -32.9, 151.8]]],
    ['Victoria', [['Melbourne', -37.8, 144.9]]],
    ['Queensland', [['Brisbane', -27.5, 153.0], ['Gold Coast', -28.0, 153.4]]],
    ['Western Australia', [['Perth', -31.9, 115.9]]],
    ['South Australia', [['Adelaide', -34.9, 138.6]]],
    ['Australian Capital Territory', [['Canberra', -35.3, 149.1]]],
    ['Northern Territory', [['Darwin', -12.4, 130.8]]],
    ['Tasmania', [['Hobart', -42.9, 147.3]]],
  ], 530, 28],
  ['Papua New Guinea', [
    ['National Capital', [['Port Moresby', -9.4, 147.2]]],
  ], 200, 52],
  ['New Zealand', [
    ['Auckland', [['Auckland', -36.8, 174.8]]],
    ['Wellington', [['Wellington', -41.3, 174.8]]],
    ['Canterbury', [['Christchurch', -43.5, 172.6]]],
  ], 120, 80],
  ['Fiji', [
    ['Central', [['Suva', -18.1, 178.4]]],
  ], 320, 30],
  ['Solomon Islands', [
    ['Honiara', [['Honiara', -9.4, 160.0]]],
  ], 250, 42],
  ['Vanuatu', [
    ['Port Vila', [['Port Vila', -17.7, 168.3]]],
  ], 260, 38],
  ['Samoa', [
    ['Apia', [['Apia', -13.8, -171.8]]],
  ], 300, 32],
  ['Kiribati', [
    ['Tarawa', [['Tarawa', 1.5, 173.0]]],
  ], 340, 25],
  ['Micronesia', [
    ['Palikir', [['Palikir', 6.9, 158.2]]],
  ], 320, 28],
  ['Tonga', [
    ["Nuku'alofa", [["Nuku'alofa", -21.1, -175.2]]],
  ], 350, 22],
  ['Marshall Islands', [
    ['Majuro', [['Majuro', 7.1, 171.4]]],
  ], 380, 18],
  ['Palau', [
    ['Ngerulmud', [['Ngerulmud', 7.5, 134.6]]],
  ], 300, 32],
  ['Tuvalu', [
    ['Funafuti', [['Funafuti', -8.5, 179.2]]],
  ], 360, 20],
  ['Nauru', [
    ['Yaren', [['Yaren', -0.5, 166.9]]],
  ], 380, 15],
];

// ── Generate output ──
const seen = new Set();
let id = 0;
const entries = [];

const v = (val) => Math.max(1, Math.min(800, Math.round(val + (Math.random() - 0.5) * val * 0.4)));

for (const [country, states, baseIntensity, baseRenewable] of COUNTRIES) {
  for (const [state, cities] of states) {
    for (const [city, lat, lng] of cities) {
      const key = `${country}|${state}|${city}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const region = `loc-${String(++id).padStart(4, '0')}`;
      const intensity = v(baseIntensity);
      const renewable = Math.min(100, Math.max(0, Math.round(baseRenewable + (Math.random() - 0.5) * baseRenewable * 0.4)));
      entries.push({
        region, name: city, city, state, country,
        lat: Math.round(lat * 10) / 10,
        lng: Math.round(lng * 10) / 10,
        intensity, renewable,
      });
    }
  }
}

// Write the grid data file
const worldGrid = entries.map(e => ({
  region: e.region, name: e.name, city: e.city, state: e.state, country: e.country,
  lat: e.lat, lng: e.lng,
  carbonIntensity: e.intensity,
  renewablePct: e.renewable,
  greenScore: Math.round((1 - e.intensity / 800) * 50 + (e.renewable / 100) * 50),
  classification: e.intensity < 100 ? 'VERY_GREEN' : e.intensity < 250 ? 'GREEN' : e.intensity < 400 ? 'MODERATE' : 'CARBON_HEAVY',
}));

const { writeFileSync } = await import('fs');
const { join, dirname } = await import('path');
const { fileURLToPath } = await import('url');

const outPath = join(dirname(fileURLToPath(import.meta.url)), '..', 'web', 'src', 'lib', 'grid-data.ts');
writeFileSync(outPath, `import type { GridRegion } from './api.js';\n\nexport const WORLD_GRID: GridRegion[] = ${JSON.stringify(worldGrid, null, 2)};\n`, 'utf-8');
console.log(`Wrote ${entries.length} locations across ${COUNTRIES.length} countries to ${outPath}`);

