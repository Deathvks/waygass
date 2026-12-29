module.exports = (sequelize, Sequelize) => {
  const User = sequelize.define("user", {
    id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: Sequelize.STRING,
      allowNull: false
    },
    lastName: {
      type: Sequelize.STRING
    },
    email: {
      type: Sequelize.STRING,
      allowNull: false,
      unique: true
    },
    password: {
      type: Sequelize.STRING,
      allowNull: false
    },
    isVerified: {
      type: Sequelize.BOOLEAN,
      defaultValue: false
    },
    authProvider: {
      type: Sequelize.STRING,
      defaultValue: 'local'
    },
    verificationToken: {
      type: Sequelize.STRING,
      allowNull: true
    },
    role: {
      type: Sequelize.STRING,
      defaultValue: 'user'
    },
    subscription: {
      type: Sequelize.STRING,
      defaultValue: 'basic'
    },

    garage: {
      type: Sequelize.TEXT,
      allowNull: true
    },
    activeGarageId: {
      type: Sequelize.STRING,
      allowNull: true
    },
    vehicleName: {
      type: Sequelize.STRING,
      allowNull: true
    },
    theme: {
      type: Sequelize.STRING,
      defaultValue: 'system'
    },
    tankSize: {
      type: Sequelize.INTEGER,
      defaultValue: 50
    },
    refuelAmount: {
      type: Sequelize.INTEGER,
      defaultValue: 20
    },
    gpsApp: {
      type: Sequelize.STRING,
      defaultValue: 'gmaps'
    },
    isPro: {
      type: Sequelize.BOOLEAN,
      defaultValue: false
    },
    cardWaylet: {
      type: Sequelize.BOOLEAN,
      defaultValue: false
    },
    cardCepsa: {
      type: Sequelize.BOOLEAN,
      defaultValue: false
    },
    fuelType: {
      type: Sequelize.STRING,
      defaultValue: 'g95'
    },
    radius: {
      type: Sequelize.INTEGER,
      defaultValue: 10
    }
  });

  return User;
};
