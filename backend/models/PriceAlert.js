module.exports = (sequelize, DataTypes) => {
  const PriceAlert = sequelize.define('PriceAlert', {
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    stationId: {
      type: DataTypes.STRING,
      allowNull: false
    },
    stationName: {
      type: DataTypes.STRING,
      allowNull: false
    },
    stationAddress: {
      type: DataTypes.STRING,
      allowNull: true
    },
    provinceCode: {
      type: DataTypes.STRING,
      allowNull: true
    },
    fuelType: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'g95'
    },
    targetPrice: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    notifyEmail: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    lastNotifiedPrice: {
      type: DataTypes.FLOAT,
      allowNull: true
    },
    lastNotifiedAt: {
      type: DataTypes.DATE,
      allowNull: true
    }
  });

  return PriceAlert;
};
