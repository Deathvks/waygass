module.exports = (sequelize, DataTypes) => {
  const FuelExpense = sequelize.define('FuelExpense', {
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    date: {
      type: DataTypes.STRING,
      allowNull: false
    },
    vehicleName: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'Vehículo principal'
    },
    stationName: {
      type: DataTypes.STRING,
      allowNull: false
    },
    fuelType: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'Gasolina 95'
    },
    liters: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    pricePerLiter: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    totalCost: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    odometer: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    note: {
      type: DataTypes.STRING,
      allowNull: true
    }
  });

  return FuelExpense;
};
