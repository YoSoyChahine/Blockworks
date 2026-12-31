const { Schema, model } = require('mongoose');
exports.ROLES = ['Constructor','Programador','Modelador','Animador','Render artist','Voice actor','Texturizador','Configurador','Diseñador','Compositor'];
exports.ACCENTS = ['piedra','esmeralda','lapis','redstone','oro','amatista'];
exports.BADGES = { verificado:'Verificado', partner:'Partner', fundador:'Organization founder' };
exports.User = model('User', new Schema({
  username:{type:String,unique:true,required:true}, email:{type:String,unique:true,required:true},
  password:{type:String,required:true}, role:{type:String,enum:['user','admin','owner'],default:'user'},
  suspended:{type:Boolean,default:false}, badges:[String], roles:[String],
  headline:String, avatar:String, banner:String, accent:String, langs:String, website:String, youtube:String, bio:String, discord:String, price:String, available:{type:Boolean,default:true},
  works:[{_id:false,title:String,desc:String,image:String,link:String}], acceptedAt:Date,
  verified:{type:Boolean,default:false}, sv:{type:Number,default:0}, tk:{h:String,kind:String,exp:Date}, pendingEmail:String, mailAt:Date,
  tfaOn:Boolean, tfa:String, tfaTmp:String, tfaLast:{type:Number,default:0}, recovery:[String], tfaFails:{type:Number,default:0}, tfaLock:Date
},{timestamps:true}));
exports.Report = model('Report', new Schema({ target:{type:Schema.Types.ObjectId,ref:'User'}, reason:String, open:{type:Boolean,default:true} },{timestamps:true}));
exports.Log = model('Log', new Schema({ admin:String, action:String, target:String },{timestamps:true}));
