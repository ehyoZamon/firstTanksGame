//Declare all the commonly used Box2D objects as variables for convenience

	window.addEventListener("load",function(){ 
		game.resize(); 
	}); 

	window.addEventListener("resize",function(){ 	
		game.resize(); 
	});

	document.addEventListener("touchmove",function(ev){
		ev.preventDefault();
	});
var b2Vec2;
var b2BodyDef; 
var b2Body;
var b2FixtureDef;
var b2World;
var b2PolygonShape;
var b2CircleShape;
var b2DebugDraw;
var b2ContactListener;
 
window.addEventListener("load",function(){
	game.init();
	b2Vec2=Box2D.Common.Math.b2Vec2;
	b2BodyDef=Box2D.Dynamics.b2BodyDef; 
	b2Body=Box2D.Dynamics.b2Body;
	b2FixtureDef=Box2D.Dynamics.b2FixtureDef;
	b2World=Box2D.Dynamics.b2World;
	b2PolygonShape=Box2D.Collision.Shapes.b2PolygonShape; 
	b2CircleShape=Box2D.Collision.Shapes.b2CircleShape;
	b2DebugDraw=Box2D.Dynamics.b2DebugDraw; 
	b2ContactListener=Box2D.Dynamics.b2ContactListener;
  
});
var game={ 
	init: function(){
             game.canvas=document.getElementById("gamecanvas"); 
             game.context=game.canvas.getContext("2d");
	     levels.init();
             loader.init();
	     mouse.init();

	     //Load All Sound Effects and Background Music	
	     /*game.loadSounds(function(){ 
		//Hide all game layers and display the start screen
		game.hideScreens(); 
		game.showScreen("gamestartscreen");
	     })*/
             game.hideScreens(); 
             game.showScreen("gamestartscreen");

	     
	     //console.log("game.init is working"); 
        },
 	loadSounds: function(onload){ 
	     game.backgroundMusic=loader.loadSound("audio/gurdonark-kindergarten");
	     game.slingshotReleasedSound=loader.loadSound("audio/released"); 
	     game.bounceSound=loader.loadSound("audio/bounce");
	     game.breakSound={
		  "glass": loader.loadSound("audio/glassbreak"),
		  "wood":  loader.loadSound("audio/woodbreak"),
	     };

	     loader.onload=onload; 
	},
	hideScreens:function(){ 
             var screens=document.getElementsByClassName("gamelayer"); 
              
             for(var i=screens.length-1;i>=0;i--){
                 var screen=screens[i];
                 screen.style.display="none"; 
             }
        },
        
        hideScreen: function(id){ 
             var screen=document.getElementById(id); 
             screen.style.display="none";
        },
 
        showScreen: function(id){ 
             var screen=document.getElementById(id);
	     if(screen){ 
             	screen.style.display="block";
	     }
        },
        showLevelScreen: function(){ 
             game.hideScreens(); 
             game.showScreen("levelselectscreen"); 
        },
	//Store current game state-intro, wait-for-firing, firing, fired, load-next-hero, success, failure
 	mode: "intro",
        
	//X & Y coordinates of the slingshot
        slingshotX: 140,
        slingshotY: 280,
        
        //X & Y coordinate of point where band is attached to slingshot
        slingshotBandX: 140+55,
        slingshotBandY: 280+23,
 
        //Flag to check if the game had ended
        ended: false,
       
        //The game score 
        score: 0,
    
        //X axis offset for panning the screen from the left to right
        offsetLeft: 0,
        start: function(){
            game.hideScreens();
            //Display the game canvas and score
            game.showScreen("gamecanvas"); 
            game.showScreen("scorescreen");

            game.mode="intro"; 
            game.currentHero=undefined;

            game.offsetLeft=0; 
            game.ended=0; 
	    //console.log("The game.start is working");
            game.animationFrame=window.requestAnimationFrame(game.animate,game.canvas);

	    //Play the background music when the game starts
	    game.startBackgroundMusic(); 
	},
        //Pan the screen so it centers at newCenter
	//(or at least as close as possible)
	panTo: function(newCenter){
		////console.log("The function game.panTo is working"); 
		//Minimum and Maximum offset
		var minOffset=0; 
		var maxOffset=game.currentLevel.backgroundImage.width-game.canvas.width; 
 
		//The current center of the screen is half the screen width from the left offset
		var currentCenter=game.offsetLeft+game.canvas.width/2; 
		
		//If the distance between new center and current center is >0 and we have not panned to the min and max offset limits, keep panning
		if(Math.abs(newCenter-currentCenter)>0 && game.offsetLeft<=maxOffset && game.offsetLeft>=minOffset){
			//We will travel half the distance from the newCenter to currentCenter in each tick
			//This will allow easing
			var deltaX=(newCenter-currentCenter)/2; 
 
			//However if deltaX is really high, the screen will pan too fast, so if it is greater than maxSpeed
			if(Math.abs(deltaX)>game.maxSpeed){ 
			   //Limit deltaX to game.maxSpeed (and keep the sign of deltaX)
			   deltaX=game.maxSpeed*Math.sign(deltaX); 
			}
		
			//And if we have almost reached the goal ,just get to the ending in this turn
			if(Math.abs(deltaX)<=1){
			   deltaX=(newCenter-currentCenter); 
			} 

			//Finally add the adjusted deltaX to offsetX so we move the screen by delta
			game.offsetLeft+=deltaX; 

			//ANd make sure we don't cross the minimum or maximum limits

			if(game.offsetLeft<=minOffset){ 
				game.offsetLeft=minOffset; 
				//Let calling function know that we have panned as close as possible to the newCenter
				return true; 
			} 
 
		}else{ 
			//Let calling function know that we have panned as close as possible to the newCenter
			return true; 
		} 
	},
	heroes: undefined,
	villains: undefined,
	countHeroesAndVillains: function(){
		//console.log("the function countHeroesAndVillains is working"); 
		game.heroes=[]; 
		game.villains=[];
		
		for(var body=box2d.world.GetBodyList();body;body=body.GetNext()){
			var entity=body.GetUserData();
			//console.log(entity);
			if(entity){
				if(entity.type==="hero"){
					game.heroes.push(body);
				}else if(entity.type==="villain"){
					game.villains.push(body); 
				} 
			} 
		}
		//console.log("all is ok");
	},
	handleGameLogic: function(){
		if(game.mode==="intro"){
			//console.log("the function intro of game.handleGameLogic is working");
			if(game.panTo(700)){ 
				game.mode="load-next-hero"; 
			} 
		}
		

		if(game.mode==="wait-for-firing"){
			
			if(mouse.dragging){
				var param=game.mouseOnCurrentHero();
				//console.log(param); 
				if(param){
					 
					game.mode="firing";
				}else{
					game.panTo(mouse.x+game.offsetLeft);
				}
			}else{ 
				game.panTo(game.slingshotX);
			}
		}

		if(game.mode==="load-next-hero"){
			//console.log("The function load-next-hero of game.handleGameLogic is working"); 
	
			//First count the heroes and villains and populate their respective arrays
			game.countHeroesAndVillains(); 

			//Check if any villains are alive, if not, end the level(success)
			if(game.villains.length===0){
				game.mode="level-success"; 
				return; 
			} 
 
			//Check if there are any more heroes left to load, if not end the level (failure)
			if(game.heroes.length===0){ 
				game.mode="level-failure"; 
				return; 
			} 
 
			//Load the hero and set mode to wait-for-firing
			if(!game.currentHero){
				 
				//Select the last hero in the heroes array 
				game.currentHero=game.heroes[game.heroes.length-1]; 
 
				//Starting position loading the hero
				var heroStartX= 180; 			
				var heroStartY= 180; 
 
				//And position it in mid-air, slightly above the slingshot
				game.currentHero.SetPosition({x:heroStartX/box2d.scale,y:heroStartY/box2d.scale});
				game.currentHero.SetLinearVelocity({x:0,y:0}); 
				game.currentHero.SetAngularVelocity(0); 
 
				//And since the hero had been sitting on the ground and is "asleep" in Box2D, "wake" it
				game.currentHero.SetAwake(true);
			}else{
				
				//Wait for hero to stop bouncing on top of the slingshot and fall asleep
				//and then switch to wait-for-firing
				game.panTo(game.slingshotX); 
 				if(!game.currentHero.IsAwake()){ 
					game.mode="wait-for-firing";
				}
			}
		}

		if(game.mode==="firing"){ 
			if(mouse.down){
				game.panTo(game.slingshotX); 
				//Limit dragging to maxDragDistance
				var distance=Math.pow(Math.pow(mouse.x-game.slingshotBandX+game.offsetLeft,2)+Math.pow(mouse.y-game.slingshotBandY,2),0.5); 
				var angle=Math.atan2(mouse.y-game.slingshotBandY,mouse.x-game.slingshotBandX); 
		
				var minDragDistance=10; 
				var maxDragDistance=120; 

				var maxAngle=Math.PI*145/180; 

				if(angle>0 && angle<maxAngle){ 
					angle=maxAngle;
				} 

				if(angle<0 && angle>-maxAngle){ 
					angle=-maxAngle; 
				} 

				//If hero has been dragged too far, limit movement
				if(distance>maxDragDistance){ 
					distance=maxDragDistance;
				} 
	
				//If the hero has been dragged in the wrong direction, limit movement
				if((mouse.x+game.offsetLeft>game.slingshotBandX)){ 
					distance=minDragDistance; 
					angle=Math.PI; 
				} 

				//Position the hero based on the distance and angle calculated earlier
				game.currentHero.SetPosition({x:(game.slingshotBandX+distance*Math.cos(angle)+
								game.offsetLeft)/box2d.scale,
							      y: (game.slingshotBandY+distance*Math.sin(angle))/box2d.scale});

							 
			}else{ 
				game.mode="fired";
				var impulseScaleFactor=0.8;
				var heroPosition=game.currentHero.GetPosition(); 
				var heroPositionX=heroPosition.x*box2d.scale; 
				var heroPositionY=heroPosition.y*box2d.scale;

				var impulse=new b2Vec2((game.slingshotBandX-heroPositionX)*impulseScaleFactor,
							(game.slingshotBandY-heroPositionY)*impulseScaleFactor);

				//Apply an impulse to the hero to fire it towards the target
				game.currentHero.ApplyImpulse(impulse,game.currentHero.GetWorldCenter()); 
				//Make sure the hero can't keep rolling indefinitely
				game.currentHero.SetAngularDamping(2);
				//Play the slingshot released sound
				//game.slingshotReleasedSound.play(); 
			}					
		}

		if(game.mode==="fired"){
			
			//Pan to the location of the current hero as it flies 
			var heroX=game.currentHero.GetPosition().x*box2d.scale; 
			
			game.panTo(heroX); 
			
			//Wait till the hero stops moving or is out of bounds
			if(!game.currentHero.IsAwake() || heroX<0 || heroX>game.currentLevel.foregroundImage.width){
				//then remove the hero from the box2d world
				box2d.world.DestroyBody(game.currentHero);
				//clear the current hero
				game.currentHero=undefined; 
				//and load next hero
				game.mode="load-next-hero";
			}
		}

		if(game.mode==="level-success" || game.mode==="level-failure"){ 
			//First pan all the way back to the left
			if(game.panTo(0)){
				//Then show the game has ended and show the ending screen
				game.ended=true; 
				game.showEndingScreen(); 
			} 
		} 
		
        },
	
	animate: function(){
	    //Animate the characters	
	    var currentTime=new Date().getTime(); 
		
	    if(game.lastUpdateTime){
		var timeStep=(currentTime-game.lastUpdateTime)/1000; 
		box2d.step(timeStep);
	    } 

	    game.lastUpdateTime=currentTime;
            //Handle panning, game states, and control flow
            game.handleGameLogic(); 
            
	    //Remove any bodies that died during this animation cycle
	    game.removeDeadBodies();

	    //Draw the background with parallax scrolling
	    //First draw the background image, offset by a fraction of the offsetLeft distance(1/4)
            //THe bigger the fraction, the closer the background appears to be
            
	    if(game.offsetLeft+game.canvas.width<=game.currentLevel.backgroundImage.width){
            game.context.drawImage(game.currentLevel.backgroundImage, game.offsetLeft/4,0,
                                   game.canvas.width,game.canvas.height,0,0,game.canvas.width,game.canvas.height);
	    }			 
            //Then draw the foreground image, offset by the entire offsetLeft distance
            
	    if(game.offsetLeft+game.canvas.width<=game.currentLevel.foregroundImage.width){
            game.context.drawImage(game.currentLevel.foregroundImage,game.offsetLeft,0,
                                   game.canvas.width,game.canvas.height,0,0,game.canvas.width,game.canvas.height);
	    }
 
            //Draw the base of the slingshot, offset by the entire offsetLeft distance
            //game.context.drawImage(game.slingshotImage,game.slingshotX-game.offsetLeft,0,game.canvas.width,
              //                     game.canvas.height,0,0,game.canvas.width,game.canvas.height);

		
	    //Draw all the bodies
	    
	    //Draw the front of the slingshot, offset by the entire offsetLeft distance
            game.context.drawImage(game.slingshotFrontImage,game.slingshotX-game.offsetLeft,game.slingshotY);
  	    game.drawAllBodies();
	    //Draw the band when we are firing the hero	
	    if(game.mode=="firing"){ 
		game.drawSlingshotBand(); 
	    }
	    //console.log("The game.animate is working");
            if(!game.ended){
		game.animationFrame=window.requestAnimationFrame(game.animate,game.canvas); 
            }
	},
	drawAllBodies: function(){ 
		//Draw debug data if a debug canvas has been set up
		if(box2d.debugCanvas){ 
		   box2d.world.DrawDebugData();
		} 
		// Iterate through all the bodies and draw them on the game canvas
		for(var body=box2d.world.GetBodyList();body;body=body.GetNext()){ 
			var entity=body.GetUserData(); 
			
			if(entity){ 
				entities.draw(entity,body.GetPosition(),body.GetAngle()); 
			} 
		}
	},
	mouseOnCurrentHero: function(){
		if(!game.currentHero){ 
			return false; 
		}
	
		var position=game.currentHero.GetPosition(); 
		//console.log(position);
		//console.log(game.currentHero);
		//Distance between center of the hero and the mouse cursor 
		var distanceSquared=Math.pow(position.x*box2d.scale-mouse.x-game.offsetLeft,2)+
					Math.pow(position.y*box2d.scale-mouse.y,2);
		//console.log(distanceSquared);
		//Radius of the hero
		var radiusSquared=Math.pow(game.currentHero.GetUserData().radius,2); 
		//console.log(radiusSquared);
		//If the distance of mouse from the center is less than the radius, mouse is on the hero
		return (distanceSquared<=radiusSquared);  
	},
	showEndingScreen: function(){
		var playNextLevel=document.getElementById("playNextLevel"); 
		var endingmessage=document.getElementById("endingmessage");

		if(game.mode==="level-success"){ 
			if(game.currentLevel.number<levels.data.length-1){ 
				//More levels availbable. Show the play nect level button
				playNextLevel.style.display="block";
			}else{ 
				endingMessage.innerHTML="All levels Complete. Well Done !!!"; 
				//No more levels. Hide the play next level button
				playNextLevel.style.display="none"; 
			} 
		}else if(game.mode==="level-failure"){
			endingmessage.innerHTML="Failed. Play Again?"; 
			//Failed level. Hide the play next level button
			playNextLevel.style.display="none"; 
		} 

		game.showScreen("endingscreen");

		//Stop the background music when the game ends
		game.stepBackgroundMusic(); 		 
	},
	removeDeadBodies: function(){
		//Iterate through all the bodies
		for(var body=box2d.world.GetBodyList();body;body=body.GetNext()){ 
			var entity=body.GetUserData(); 
			if(entity){
				var entityX=body.GetPosition().x*box2d.scale; 

				//If the entity goes out of bounds or its health goes below 0
				if(entityX<0 || entityX>game.currentLevel.foregroundImage.width ||
				   (entity.health!==undefined && entity.health<=0)){
					//Remove the entity from the box2d world
					box2d.world.DestroyBody(body); 

					//Update the score is a villain is killed
					if(entity.type==="villain"){
						game.score+=entity.calories; 
						document.getElementById("score").innerHTML="Score:"+game.score;
					}  

					//If entity has a break sound, play the sound
					if(entity.breakSound){ 
						entity.breakSound.play();
					}
				} 
			}
		}	 
	},
	drawSlingshotBand: function(){
		game.context.strokeStyle="rgb(68,31,11)";//Dark brown color
		game.context.lineWidth=7;//Draw a thick line
	
		//Use angle hero had been dragged and radius to calculate coordinates of edge of hero 
		var radius=game.currentHero.GetUserData().radius+1;//1px extra padding
		var heroX=game.currentHero.GetPosition().x*box2d.scale; 
		var heroY=game.currentHero.GetPosition().y*box2d.scale; 
 		var angle=Math.atan2(game.slingshotBandY-heroY,game.SlingshotBandX-heroX); 

		//This is the X, Y position of the point where the band touches the hero
		var heroFarEdgeX=heroX-radius*Math.cos(angle); 
		var heroFarEdgeY=heroY-radius*Math.sin(angle); 
			
		game.context.beginPath(); 
 		//Start line from top of slingshot(the back side)
 		game.context.moveTo(game.slingshotBandX-game.offsetLeft,game.slingshotBandY);
                game.context.lineTo(heroX-game.offsetLeft,heroY); 
		game.context.stroke(); 
 
		//Draw the hero on the back band
		entities.draw(game.currentHero.GetUserData(),game.currentHero.GetPosition(),game.currentHero.GetAngle()); 
		game.context.beginPath(); 
		//Move to the edge of hero farthest from slingshot top
		game.context.moveTo(heroFarEdgeX-game.offsetLeft,heroFarEdgeY); 

		//Draw line back to top of slingshot (the front side)
		game.context.lineTo(game.slingshotBandX-game.offsetLef-40,game.slingshotBandY+15); 
		game.context.stroke();   
	},	
	restartLevel: function(){
		window.cancelAnimationFrame(game.animationFrame); 
		game.lastUpdateTime=undefined;
		levels.load(game.currentLevel.number); 
	},
	startNextLevel: function(){
		window.cancelAnimationFrame(game.animationFrame); 
		game.lastUpdateTime=undefined; 
		levels.load(game.currentLevel.number+1); 
	},
	startBackgroundMusic: function(){
		//game.backgroundMusic.play();
		//game.setBackgroundMusic.play(); 
	},
	stopBackgroundMusic: function(){
		game.backgroundMusic.pause();
		//Go to the beginnig of the song 
		game.backgroundMusic.currentTime=0; 
		
		game.setBackgroundMusicButton(); 
	},

	toggleBackgroundMusic: function(){ 
		if(game.backgroundMusic.paused){ 
			game.backgroundMusic.play(); 
		}else {
			game.backgroundMusic.pause(); 
		} 

		game.setBackgroundMusicButton(); 
	},

	setBackgroundMusicButton: function(){ 
		var toggleMusic=document.getElementById("toggleMusic"); 
		
		if(game.backgroundMusic.paused){ 
			toggleMusic.src="images/icons/nosound.png"; 
		}else{ 
			toggleMusic.src="images/icons/sound.png"; 
		}
	},
	scale: 1,
	resize: function(){ 
		console.log("The function game.resize is working");
		var maxWidth=window.innerWidth; 
                var maxHeight=window.innerHeight;
 
		var scale=Math.min(maxWidth/640,maxHeight/480); 

		var gameContainer=document.getElementById("gamecontainer");
	
		gameContainer.style.transform="translate(-50%,-50%) "+"scale("+scale+");";
		gameContainer.style.width=window.innerWidth;
                gameContainer.style.height=window.innerHeight;
	
		//Find the maximum width we can set bases on the current level
		//and clamp the value between 640 and 1024
	
		var width=Math.max(640,Math.min(1024,maxWidth/scale)); 

		//Apply this new width to game container and game canvas

		gameContainer.style.width=width+"px";
 
		var gameCanvas=document.getElementById("gamecanvas"); 
 
		gameCanvas.width=width; 
		
		game.scale=scale;
		console.log(scale);

	},
	playGame: function(){
		//Initialize audio for mobile Safari
		if(window.wAudio){
			window.wAudio.playMutedSound(); 
		} 

		game.showLevelScreen();
	},
}; 


var mouse={
	x: 0,
	y: 0,
	down: false,
	dragging: false,

	init: function(){
		//console.log("The mouse.init is working"); 
		var canvas=document.getElementById("gamecanvas"); 
		
		canvas.addEventListener("mousemove",mouse.mousemovehandler,false); 
		canvas.addEventListener("mousedown",mouse.mousedownhandler,false); 
		canvas.addEventListener("mouseup",mouse.mouseuphandler,false); 
 		canvas.addEventListener("mouseout",mouse.mouseuphandler,false);

		//Handle touchmove separately
                canvas.addEventListener("touchmove",mouse.touchmovehandler,false); 
 
		//Reuse mouse handler for touchstart, touchend, touchcancel
 
		canvas.addEventListener("touchstart",mouse.mousedownhandler,false); 
		canvas.addEventListener("touchend",mouse.mouseuphandler,false); 
		canvas.addEventListener("touchcancel",mouse.mouseuphandler,false); 
 	},
	
	touchmovehandler:function(ev){
		var touch=ev.targetTouches[0]; 
		var offset=game.canvas.getBoundingClientRect(); 

		mouse.x=(touch.clientX-offset.left)/game.scale; 
		mouse.y=(touch.clientY-offset.top)/game.scale;

		if(mouse.down){
			mouse.dragging=true; 
		} 

		ev.preventDefault();
	},
	mousemovehandler: function(ev){
		//console.log("The mouse.mousemovehandler is working"); 
		var offset=game.canvas.getBoundingClientRect(); 
		mouse.x=ev.clientX-offset.left; 
		mouse.y=ev.clientY-offset.top; 
 
		if(mouse.down){ 
			mouse.dragging=true; 
		} 

		ev.preventDefault();
	},
	
	mousedownhandler: function(ev){
		//console.log("The mouse.mousedownhandler is working"); 
		mouse.down=true; 
		
		ev.preventDefault();
	},

	mouseuphandler: function(ev){
		mouse.down=false; 
		mouse.dragging=false; 
	
		ev.preventDefault(); 
	},
}; 
var levels={
	data: [{//First level
		foreground: "desert-foreground",
                background: "clouds-background",
                entities: [
			  //The ground
			{type: "ground",name:"dirt",x:500,y:440,width:1000,height:20,isStatic: true},
			  //The slingshot wooder frame
		        {type: "ground",name:"wood",x:190,y:390,width:30,height:80,isStatic:true},
			{type: "block",name:"wood",x:500,y:380,angle:90,width:100,height:25},
			{type: "block",name:"glass",x:500,y:280,angle:90,width:100,height:25},
			{type: "villain",name:"burger",x:500,y:205,calories: 590},

			{type: "block",name:"wood",x:800,y:380,angle:90,width:100,height:25},
			{type: "block",name:"glass",x:800,y:280,angle:90,width:100,height:25},
			{type: "villain",name:"fries",x:800,y:205,calories: 420},
			
			{type: "hero",name:"orange",x:80,y:405},
			{type: "hero",name:"apple",x:140,y:405}]},
		{//Second level
		foreground: "desert-foreground",
		background: "clouds-background",
		entities:[
			   //The ground
			   {type: "ground",name:"wood",x:190,y:390,width:30,height:80,isStatic: true},
			   
			   //The slingshot wooder frame
			   {type: "block",name: "wood", x:850, y:380, angle: 90, width: 100, height: 25},
			   {type: "block",name: "wood", x:700, y:380, angle: 90, width: 100, height: 25},
			   {type: "block",name: "wood", x:550, y:380, angle: 90, width: 100, height: 25},
			   {type: "block",name: "glass",x:625, y:316, width: 150, height: 25},
			   {type: "block",name: "glass",x:775, y:316, width: 150, height: 25},

			   {type: "block",name: "glass", x:625, y: 252, angle: 90, width: 100, height: 25},
 			   {type: "block",name: "glass", x:775, y: 252, angle: 90, width: 100, height: 25},
			   {type: "block",name: "wood",  x:700, y:190, width: 150, height: 25},

			   {type: 'villain', name: "burger", x: 700, y: 152, calories: 590},
			   {type: 'villain', name: "fries", x: 625, y:405, calories: 420},
			   {type: 'villain', name: "sodacan", x:775, y:400, calories: 150},
	
			   {type: "hero", name: "strawberry", x:30, y:415},
			   {type: "hero", name: "orange", x:80, y:405},
			   {type: "hero", name: "apple", x: 140, y:405}]}
		],		
        init: function(){
               var levelSelectScreen=document.getElementById("levelselectscreen");
            
               var buttonClickHandler=function(){ 
                    game.hideScreen("levelselectscreen"); 
                    levels.load(this.value-1);
               }; 
 
               for(var i=0;i<levels.data.length;i++){
                    var button=document.createElement("input"); 
		  
                    button.type="button";
                    button.value=(i+1); 
                    button.addEventListener("click",buttonClickHandler);
 
                    levelSelectScreen.appendChild(button);
		    //console.log("The levels.init is working");
               }

	      
		
	},
	
	load: function(number){
	      //Initialize a box2d world whenever the level is loaded
	      box2d.init();
	      //Declare a new currentLevel object
	      game.currentLevel={number: number};
	      game.score=0; 
              
	      document.getElementById("score").innerHTML="Score: "+game.score; 
              var level=levels.data[number];
	            
	      //Load the background, foreground, and slingshow images
              game.currentLevel.backgroundImage=loader.loadImage("images/backgrounds/"+level.background+".png");
	      game.currentLevel.foregroundImage=loader.loadImage("images/backgrounds/"+level.foreground+".png"); 
              game.slingshotImage=loader.loadImage("images/slingshot.png"); 
              game.slingshotFrontImage=loader.loadImage("images/slingshot.png");
	     
	      //Load all the entities 
		for(var i=level.entities.length-1;i>=0;i--){ 
			var entity=level.entities[i]; 
 
			entities.create(entity); 
		} 
	      //box2d.setupDebugDraw(); 
	      //box2d.animate();
	      //Call game.start() once the assets have loaded
              loader.onload=game.start;
              //console.log("The levels.load is working");
        },
 				
};

var loader={  
 	loaded: true, 
        loadedCount: 0, 
	totalCount: 0,
        onload: game.start,
	init: function(){
             var mp3Support, oggSupport;
 
             var audio=document.createElement("audio");
             
	     if(audio.canPlayType){
                  mp3Support="" !==audio.canPlayType("audio/mpeg"); 
                  oggSupport="" !==audio.canPlayType("audio/ogg;codecs='vorbis'"); 
             }else{ 
                  //The audio tag is not supported
                  mp3Support=false;
                  oggSupport=false; 
             }
		loader.soundFileExtn=oggSupport ? ".ogg": mp3Support ? ".mp3":undefined;
	      //console.log("The loader.init is working");
	},
	loadImage: function(url){ 
 		this.loaded=false; 
 		this.totalCount++;
 		game.showScreen("loadingscreen");

		var image=new Image();
                image.addEventListener("load",loader.itemLoaded,false);
		image.src=url; 
		//console.log("The loader.loadImage is working");
		return image; 
	},

	soundFileExtn: ".ogg",
	
	loadSound: function(url){
                  
		this.loaded=false; 
		this.totalCount++;

		game.showScreen("loadingScreen");
		
		var audio=new (window.wAudio || Audio)(); 
 
                audio.addEventListener("canplaythrough",loader.itemLoaded,false);
		audio.src=url+loader.soundFileExtn; 
                //console.log("The loader.loadSound is working");
                return audio; 
	},

	itemLoaded: function(ev){
                //console.log("The item is loaded");
		//Stop listening for event type (load or canplaythrough) for this item
		//now that it has been loaded
		
		ev.target.removeEventListener(ev.type,loader.itemLoaded,false); 
 
		loader.loadedCount++;

		document.getElementById("loadingmessage").innerHTML="Loaded "+loader.loadedCount+" of "+loader.totalCount; 
		
		if(loader.loadedCount===loader.totalCount){
			//console.log("The images are loaded completely"); 
			//Loader has loaded completely..
 			//Reset and clear the loader
			loader.loaded=true;
 			loader.loadedCount=0; 
 			loader.totalCount=0;
			
			//Hide the loading screen
			game.hideScreen("loadingscreen");
			
			if(loader.onload){
				
				loader.onload(); 
                                loader.onload=undefined; 
			}
		} 
	},     
};

var entities={
     definitions:{
	"glass":{
		fullHealth: 100,
		density: 2.4,
		friction: 0.4, 
		restitution: 0.15
	},
	"wood":{ 
		fullHealth: 500,
		density: 0.7,
		friction: 0.4,
		resitution: 0.4
	},
	"dirt":{
		density: 3.0,
		friction: 1.5,
		restitution: 0.2
	},
	"burger":{
		shape: "circle",
		fullHealth: 40,
		radius: 25,
		density: 1,
		friction: 0.5,
		restitution: 0.4
	},
	"sodacan":{
		shape: "rectangle",
		fullHealth: 80,
		width: 40,
		height: 60,
		density: 1,
		friction: 0.5,
		restitution: 0.7
	},
	"fries":{
		shape: "rectangle",
		fullHealth: 50,
		width: 40,
		height: 50,
		density: 1,
		friction: 0.5,
		restitution: 0.6
	},
	"apple":{
		shape: "circle",
		radius: 25,
		density: 1.5,
		friction: 0.5,
		restitution: 0.4
	},
	orange:{
		shape: "circle",
		radius: 25,
		density: 1.5,
		friction: 0.5,
		restitution: 0.4
	},
	"strawberry":{
		shape: "circle",
		radius: 15,
		density: 2.0,
		friction: 0.5,
		restitution: 0.4
	}
     },
	//Take the entity, create a Box2d body, and add it to the world
	create: function(entity){	
		var definition=entities.definitions[entity.name];   	
		if(!definition){
			//console.log("Undefined entity name",entity.name); 
             
			return; 
		} 
 
 		switch(entity.type){ 
			case "block"://simple rectangles
				entity.health=definition.fullHealth; 
				entity.fullHealth=definition.fullHealth; 
				entity.shape="rectangle";
				entity.sprite=loader.loadImage("images/entities/"+entity.name+".png"); 
				//entity.breakSound=game.breakSound[entity.name];
				box2d.createRectangle(entity,definition); 
 			 	break; 
			case "ground": //simple rectangles
				//No need for health. These are indestructible
				entity.shape="rectangle";
				//No need for sprites. These won't be drawn at all
				box2d.createRectangle(entity,definition); 
				break; 
			case "hero": //simple circles
			case "villain": // can be circles or rectangles
				entity.health=definition.fullHealth;
				entity.fullHealth=definition.fullHealth; 
				entity.sprite=loader.loadImage("images/entities/"+entity.name+".png"); 	
				entity.shape=definition.shape; 
				entity.bounceSound=game.bounceSound;		
				if(definition.shape==="circle"){ 
					entity.radius=definition.radius; 
					box2d.createCircle(entity,definition); 
				}else if(definition.shape==="rectangle"){
					entity.width=definition.width; 
					entity.height=definition.height; 
					box2d.createRectangle(entity, definition); 
				}
				break; 
			default: 
				//console.log("Undefined entity type",entity.type);
				break; 
			}
 		
	},

	//Take the entity, its position, and its angle and draw it on the game canvas
	draw: function(entity, position, angle){
		game.context.translate(position.x*box2d.scale-game.offsetLeft,position.y*box2d.scale);
		game.context.rotate(angle); 
		var padding=1; 

		switch(entity.type){ 
			case "block":
				game.context.drawImage(entity.sprite,0,0,entity.sprite.width,entity.sprite.height,
							-entity.width/2-padding,-entity.height/2-padding,
							entity.width+2*padding,entity.height+2*padding);
				break; 
			case "villain": 
			case "hero": 
				if(entity.shape==="circle"){ 
				   game.context.drawImage(entity.sprite,0,0,entity.sprite.width,
							  entity.sprite.height,-entity.radius-padding,-entity.radius-padding,
							  entity.radius*2+2*padding,entity.radius*2+2*padding);
				}else if(entity.shape==="rectangle"){ 
				   game.context.drawImage(entity.sprite,0,0,entity.sprite.width,entity.sprite.height,
							  -entity.width/2-padding,-entity.height/2-padding,
							   entity.width+2*padding,entity.height+2*padding); 
				} 
				break;
			case "ground": 
				//Do nothing... We draw objects like the ground & slingshot separately	
				break; 
		 	}
	game.context.rotate(-angle);
	game.context.translate(-position.x*box2d.scale+game.offsetLeft,-position.y*box2d.scale);
	}

		
	 
};


var box2d={
	scale: 30,
	timeStep: 1/60,
	velocityIterations: 8,
	positionIterations: 3,
	init: function(){
		//console.log("the function box2d.init is working"); 
		//Set up the Box2D world that will do most of the physics calculation
		var gravity=new b2Vec2(0,9.8);
		var allowSleep=true; 
		
		box2d.world=new b2World(gravity,allowSleep);
		//Activate debug drawing. Comment the line below to disable it.
		box2d.setupDebugDraw();
		this.handleCollisions(); 
		
	},
	handleCollisions: function(){
		var listener=new b2ContactListener();

		listener.PostSolve=function(contact,impulse){ 
			var body1=contact.GetFixtureA().GetBody(); 
			var body2=contact.GetFixtureB().GetBody(); 
			var entity1=body1.GetUserData(); 
			var entity2=body2.GetUserData(); 
 
			var impulseAlongNormal=Math.abs(impulse.normalImpulses[0]); 

			//This listener is called a little too often. Filter out very tiny impulses.
			
			if(impulseAlongNormal>5){ 
				//If objects have a health, reduce health by the impulse value
				if(entity1.health){ 
					entity1.health-=impulseAlongNormal; 
				}

				if(entity2.health){ 
					entity2.health-=impulseAlongNormal; 
				}

				//If entities have a bounce sound, play the sound
				if(entity1.bounceSound){ 
					entity1.bounceSound.play(); 
				} 

				if(entity2.bounceSound){ 
					entity2.bounceSound.play(); 
				} 

			} 
		}; 

		box2d.world.SetContactListener(listener); 	
	},
	debugCanvas: undefined,
	setupDebugDraw: function(){
		//Dynamically create a canvas for the debuf drawing
		if(!box2d.debugCanvas){ 
			var canvas=document.createElement("canvas"); 

			canvas.width=1024; 
			canvas.height=480; 
			document.body.appendChild(canvas); 
			canvas.style.top="480px";
			canvas.style.left="0px"; 
			canvas.style.position="absolute"; 
			canvas.style.background="white"; 
			box2d.debugCanvas=canvas; 
		}
		
		//Set up Debug Draw
		var debugContext=box2d.debugCanvas.getContext("2d");
		var debugDraw=new b2DebugDraw();

		debugDraw.SetSprite(debugContext); 
		debugDraw.SetDrawScale(box2d.scale);
		debugDraw.SetFillAlpha(0.3); 
		debugDraw.SetLineThickness(1.0); 
		debugDraw.SetFlags(b2DebugDraw.e_shapeBit | b2DebugDraw.e_jointBit);
		box2d.world.SetDebugDraw(debugDraw);
	},	
	createRectangle: function(entity, definition){
		//console.log("the function box2d.createRectangle is working"); 
		var bodyDef=new b2BodyDef; 
		
		if(entity.isStatic){
			bodyDef.type=b2Body.b2_staticBody;
		}else{
			bodyDef.type=b2Body.b2_dynamicBody;
		}	        

		bodyDef.position.x=entity.x/box2d.scale;
		bodyDef.position.y=entity.y/box2d.scale;

		if(entity.angle){
			bodyDef.angle=Math.PI*entity.angle/180;
		}
	
		var fixtureDef=new b2FixtureDef(); 
		
		fixtureDef.density=definition.density; 
		fixtureDef.friction=definition.friction; 	
		fixtureDef.restitution=definition.restitution; 
 
		fixtureDef.shape=new b2PolygonShape(); 
		fixtureDef.shape.SetAsBox(entity.width/2/box2d.scale,entity.height/2/box2d.scale);

		var  body=box2d.world.CreateBody(bodyDef);

		body.SetUserData(entity); 
		body.CreateFixture(fixtureDef);
		return body;
	},

	createCircle: function(entity, definition){
		//console.log("the function box2d.createCircle is working");
		var bodyDef=new b2BodyDef(); 
 
		if(entity.isStatic){
			bodyDef.type=b2Body.b2_staticBody; 
		}else{ 
			bodyDef.type=b2Body.b2_dynamicBody; 
		} 
 
		bodyDef.position.x=entity.x/box2d.scale; 
		bodyDef.position.y=entity.y/box2d.scale; 
 
		if(entity.angle){ 
			bodyDef.angle=entity.angle*Math.PI/180; 
		} 
 
		var fixtureDef=new b2FixtureDef(); 

		fixtureDef.density=definition.density; 
		fixtureDef.friction=definition.friction; 
		fixtureDef.restitution=definition.restitution; 

		fixtureDef.shape=new b2CircleShape(entity.radius/box2d.scale); 
 
		var body=box2d.world.CreateBody(bodyDef); 
 
		body.SetUserData(entity); 
		body.CreateFixture(fixtureDef); 
 
		return body; 
	},
	step: function(timeStep){	
		//console.log("box2d.step is working ");
		//As per Box2d docs, if the timeStep is larger than 1/30,
		//Box2d can start having problems with collision detection
		//So cap timeStep at 1/30

		if(timeStep>1/30){ 
			timeStep=1/30; 
		} 

		//velocity iterations= 8 
		//position iterations= 3

		box2d.world.Step(timeStep,8,3);		 
	},
};

