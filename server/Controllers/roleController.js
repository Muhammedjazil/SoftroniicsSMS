const { Staff: Role } = require("../Models/roleModel"); //we import staff model and give Role as a name
const { Staff } = require("../Models/staffModel");

const createnewrole = async (req, res) => {
    try {
        const { role, description, permissions } = req.body;

        if (!role || !description) {
            return res.status(400).json({
                message: "Role and description are required!"
            });
        }

        const admin = await Role.create({
            role: role.trim(),
            description: description.trim(),
            permissions
        });

        return res.status(201).json({
            message: "Role created successfully",
            data: admin
        });

    } catch (error) {
        console.log("ERROR CODE:", error.code);
        console.log("ERROR MESSAGE:", error.message);
        console.log("DUPLICATE FIELD:", error.keyPattern);
        console.log("DUPLICATE VALUE:", error.keyValue);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "This role already exists",
                field: error.keyPattern,
                value: error.keyValue
            });
        }

        return res.status(500).json({
            message: error.message
        });
    }
};

const takeallrole=async(req,res)=>{
  try{
    let allrole=await Role.find();
    res.json(allrole)
  }
  catch(error){
    res.json({message:"no role found!"})
  }
}

const updaterole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role, description, permissions } = req.body;

    if (!role || !description) {
      return res.status(400).json({
        message: "Role and description are required!",
      });
    }

    const updatedrole = await Role.findByIdAndUpdate(
      id,
      {
        role: role.trim(),
        description: description.trim(),
        permissions,
      },
      { new: true, runValidators: true }
    );

    if (!updatedrole) {
      return res.status(404).json({ message: "Role not found!" });
    }

    return res.status(200).json({
      message: "Role updated successfully!",
      data: updatedrole,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "This role already exists" });
    }
    return res.status(500).json({ message: error.message || "Role not updated!" });
  }
};

const roleremove = async (req, res) => {
  try {
    const { id } = req.params;
    const assignedStaffCount = await Staff.countDocuments({
      role: id,
      isDeleted: false,
    });

    if (assignedStaffCount > 0) {
      return res.status(400).json({
        message: `Cannot delete role: it is currently assigned to ${assignedStaffCount} active staff member(s).`,
      });
    }

    const remove = await Role.findByIdAndDelete(id);
    if (!remove) {
      return res.status(404).json({ message: "Role not found!" });
    }

    return res.status(200).json({ message: "Role removed successfully!" });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Role not removed!" });
  }
};

const changestatus=async(req,res)=>{
  try{
    const {id}=req.params;
    const role=await Role.findById(id)
    role.isActive=!role.isActive
    await role.save()
    res.json("status updeted")
  }
  catch(error){
    res.json({message:"ststus not changed!"})
  }
}

module.exports = {
    createnewrole,
    takeallrole,
    updaterole,
    roleremove,
    changestatus
};