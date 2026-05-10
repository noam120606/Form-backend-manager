export default {

    port: process.env.PORT || 3000,

    cors: process.env.NODE_ENV === 'production' ? {
        origin: 'https://forms.noam.ovh',
        optionsSuccessStatus: 200,
    } : {
        origin: '*',
    },
    
};