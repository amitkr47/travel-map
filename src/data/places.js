// Popular Indian travel places: [name, state, latitude, longitude, "other spellings | separated"].
// Used for INSTANT, spelling-tolerant suggestions (no waiting for the internet). Add your own lines any time.
const RAW = `
Bengaluru|Karnataka|12.97|77.59|bangalore|bengalooru
Mumbai|Maharashtra|19.08|72.88|bombay
Delhi|Delhi|28.61|77.21|new delhi
Kolkata|West Bengal|22.57|88.36|calcutta
Chennai|Tamil Nadu|13.08|80.27|madras
Hyderabad|Telangana|17.39|78.49
Pune|Maharashtra|18.52|73.86|poona
Ahmedabad|Gujarat|23.02|72.57
Jaipur|Rajasthan|26.91|75.79
Lucknow|Uttar Pradesh|26.85|80.95
Nagpur|Maharashtra|21.15|79.09
Indore|Madhya Pradesh|22.72|75.86
Bhopal|Madhya Pradesh|23.26|77.41
Patna|Bihar|25.59|85.14
Chandigarh|Chandigarh|30.73|76.78
Kochi|Kerala|9.93|76.27|cochin|ernakulam
Thiruvananthapuram|Kerala|8.52|76.94|trivandrum
Visakhapatnam|Andhra Pradesh|17.69|83.22|vizag|vishakhapatnam
Bhubaneswar|Odisha|20.30|85.82
Guwahati|Assam|26.14|91.74
Mysuru|Karnataka|12.30|76.64|mysore
Mangaluru|Karnataka|12.91|74.86|mangalore
Coimbatore|Tamil Nadu|11.02|76.96
Madurai|Tamil Nadu|9.92|78.12
Surat|Gujarat|21.17|72.83
Vadodara|Gujarat|22.31|73.18|baroda
Ranchi|Jharkhand|23.34|85.31
Raipur|Chhattisgarh|21.25|81.63
Dehradun|Uttarakhand|30.32|78.03
Amritsar|Punjab|31.63|74.87
Varanasi|Uttar Pradesh|25.32|83.01|benares|banaras|kashi
Agra|Uttar Pradesh|27.18|78.02
Prayagraj|Uttar Pradesh|25.44|81.85|allahabad
Ayodhya|Uttar Pradesh|26.80|82.20
Mathura|Uttar Pradesh|27.49|77.67
Vrindavan|Uttar Pradesh|27.58|77.70
Jodhpur|Rajasthan|26.24|73.02
Udaipur|Rajasthan|24.58|73.71
Jaisalmer|Rajasthan|26.92|70.91
Pushkar|Rajasthan|26.49|74.55
Bikaner|Rajasthan|28.02|73.31
Mount Abu|Rajasthan|24.59|72.71
Ajmer|Rajasthan|26.45|74.64
Chittorgarh|Rajasthan|24.88|74.63|chittor
Ranthambore|Rajasthan|26.02|76.50
Manali|Himachal Pradesh|32.24|77.19
Shimla|Himachal Pradesh|31.10|77.17|simla
Dharamshala|Himachal Pradesh|32.22|76.32
McLeod Ganj|Himachal Pradesh|32.24|76.32|mcleodganj
Kasol|Himachal Pradesh|32.01|77.31
Kaza|Himachal Pradesh|32.23|78.07|spiti|spiti valley
Leh|Ladakh|34.16|77.58|ladakh
Srinagar|Jammu and Kashmir|34.08|74.80
Gulmarg|Jammu and Kashmir|34.05|74.38
Pahalgam|Jammu and Kashmir|34.02|75.32
Rishikesh|Uttarakhand|30.09|78.27
Haridwar|Uttarakhand|29.95|78.16
Mussoorie|Uttarakhand|30.46|78.07
Nainital|Uttarakhand|29.38|79.46
Auli|Uttarakhand|30.53|79.57
Kedarnath|Uttarakhand|30.74|79.07
Jim Corbett National Park|Uttarakhand|29.53|78.77|corbett
Darjeeling|West Bengal|27.04|88.26
Gangtok|Sikkim|27.33|88.61
Shillong|Meghalaya|25.57|91.88
Cherrapunji|Meghalaya|25.30|91.70|sohra
Kaziranga|Assam|26.58|93.17
Tawang|Arunachal Pradesh|27.59|91.86
Kohima|Nagaland|25.67|94.11
Imphal|Manipur|24.82|93.94
Puri|Odisha|19.81|85.83
Konark|Odisha|19.89|86.09
Panaji|Goa|15.50|73.83|goa|panjim
Calangute|Goa|15.54|73.76
Hampi|Karnataka|15.34|76.46
Badami|Karnataka|15.92|75.68
Gokarna|Karnataka|14.55|74.32
Udupi|Karnataka|13.34|74.75
Chikmagalur|Karnataka|13.32|75.77|chikkamagaluru|chikmagaluru|chickmagalur
Madikeri|Karnataka|12.42|75.74|coorg|kodagu
Sakleshpur|Karnataka|12.94|75.78
Nandi Hills|Karnataka|13.37|77.68
Shravanabelagola|Karnataka|12.85|76.49
Jog Falls|Karnataka|14.23|74.81
Bandipur National Park|Karnataka|11.67|76.63
Ooty|Tamil Nadu|11.41|76.70|udhagamandalam|ootacamund
Kodaikanal|Tamil Nadu|10.24|77.49
Munnar|Kerala|10.09|77.06
Alappuzha|Kerala|9.49|76.34|alleppey
Thekkady|Kerala|9.60|77.17|periyar
Wayanad|Kerala|11.69|76.08
Varkala|Kerala|8.73|76.72
Kanyakumari|Tamil Nadu|8.08|77.54|cape comorin
Rameswaram|Tamil Nadu|9.29|79.31
Puducherry|Puducherry|11.94|79.81|pondicherry|pondy
Mahabalipuram|Tamil Nadu|12.62|80.19|mamallapuram
Thanjavur|Tamil Nadu|10.79|79.14|tanjore
Tirupati|Andhra Pradesh|13.63|79.42
Gandikota|Andhra Pradesh|14.81|78.28
Lepakshi|Andhra Pradesh|13.80|77.61
Lonavala|Maharashtra|18.75|73.41
Mahabaleshwar|Maharashtra|17.92|73.66
Aurangabad|Maharashtra|19.88|75.34|sambhajinagar
Ajanta Caves|Maharashtra|20.55|75.70|ajanta
Ellora Caves|Maharashtra|20.03|75.18|ellora
Nashik|Maharashtra|19.99|73.79|nasik
Shirdi|Maharashtra|19.77|74.48
Khajuraho|Madhya Pradesh|24.85|79.92
Orchha|Madhya Pradesh|25.35|78.64
Jhansi|Uttar Pradesh|25.45|78.57
Sanchi|Madhya Pradesh|23.48|77.74
Gwalior|Madhya Pradesh|26.22|78.18
Ujjain|Madhya Pradesh|23.18|75.78
Bodh Gaya|Bihar|24.70|84.99|bodhgaya
Nalanda|Bihar|25.14|85.44
Rann of Kutch|Gujarat|23.73|69.86|kutch|kachchh|white rann
Dwarka|Gujarat|22.24|68.97
Somnath|Gujarat|20.89|70.40
Statue of Unity|Gujarat|21.84|73.72|kevadia
Diu|Daman and Diu|20.71|70.99
Port Blair|Andaman and Nicobar Islands|11.62|92.73|andaman
Havelock Island|Andaman and Nicobar Islands|11.97|92.99|swaraj dweep
Charminar|Telangana|17.36|78.47
Golconda Fort|Telangana|17.38|78.40|golkonda
Taj Mahal|Uttar Pradesh|27.17|78.04
Red Fort|Delhi|28.66|77.24|lal qila
India Gate|Delhi|28.61|77.23
Qutub Minar|Delhi|28.52|77.19|qutab minar
Gateway of India|Maharashtra|18.92|72.83
Hawa Mahal|Rajasthan|26.92|75.83
Amer Fort|Rajasthan|26.99|75.85|amber fort
`
export const PLACES = RAW.trim().split('\n').map(l => { const [name, state, lat, lon, ...alias] = l.split('|'); return [name, state, +lat, +lon, alias] })
