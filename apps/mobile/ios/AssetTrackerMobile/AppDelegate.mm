#import "AppDelegate.h"

#import <React/RCTBundleURLProvider.h>

static UIColor *SplashBackgroundColor(void)
{
  return [UIColor colorWithRed:6.0 / 255.0
                         green:16.0 / 255.0
                          blue:24.0 / 255.0
                         alpha:1.0];
}

@implementation AppDelegate

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
  self.moduleName = @"AssetTrackerMobile";
  // You can add your custom initial props in the dictionary below.
  // They will be passed down to the ViewController used by React Native.
  self.initialProps = @{};

  return [super application:application didFinishLaunchingWithOptions:launchOptions];
}

- (void)customizeRootView:(RCTRootView *)rootView
{
  [super customizeRootView:rootView];
  rootView.backgroundColor = SplashBackgroundColor();
}

- (NSURL *)sourceURLForBridge:(RCTBridge *)bridge
{
  return [self bundleURL];
}

- (NSURL *)bundleURL
{
#if DEBUG
  return [[RCTBundleURLProvider sharedSettings] jsBundleURLForBundleRoot:@"index"];
#else
  return [[NSBundle mainBundle] URLForResource:@"main" withExtension:@"jsbundle"];
#endif
}

@end
