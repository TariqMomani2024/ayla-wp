(function () {
    // Visitors whose browser language is Arabic or English go straight to that site; everyone else picks.
    var lang = (navigator.language || '').slice(0, 2).toLowerCase();
    if (lang === 'ar' || lang === 'en') { location.replace('/' + lang + '/'); }
}());
