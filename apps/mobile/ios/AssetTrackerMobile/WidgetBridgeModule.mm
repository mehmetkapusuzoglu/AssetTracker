#import "WidgetBridgeModule.h"

#import <React/RCTConvert.h>
#import <React/RCTLog.h>

static NSString *const kAppGroupId = @"group.com.muberracelen.assettracker";

@implementation WidgetBridgeModule

RCT_EXPORT_MODULE(WidgetBridge);

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

RCT_EXPORT_METHOD(updateSnapshot
                  : (NSDictionary *)snapshot resolver
                  : (RCTPromiseResolveBlock)resolve rejecter
                  : (RCTPromiseRejectBlock)reject)
{
  NSUserDefaults *defaults = [[NSUserDefaults alloc] initWithSuiteName:kAppGroupId];
  if (defaults == nil) {
    reject(@"no_app_group", @"App Group is not configured. See ios/WIDGET_SETUP.md", nil);
    return;
  }

  [defaults setDouble:[RCTConvert double:snapshot[@"totalValueTRY"]] forKey:@"totalValueTRY"];
  [defaults setObject:[RCTConvert NSString:snapshot[@"totalValueFormatted"]]
               forKey:@"totalValueFormatted"];
  if (snapshot[@"totalGainTRY"] != nil) {
    [defaults setDouble:[RCTConvert double:snapshot[@"totalGainTRY"]] forKey:@"totalGainTRY"];
  }
  if (snapshot[@"totalGainFormatted"] != nil) {
    [defaults setObject:[RCTConvert NSString:snapshot[@"totalGainFormatted"]]
                 forKey:@"totalGainFormatted"];
  }
  [defaults setDouble:[RCTConvert double:snapshot[@"dailyChangeTRY"]] forKey:@"dailyChangeTRY"];
  [defaults setObject:[RCTConvert NSString:snapshot[@"dailyChangeFormatted"]]
               forKey:@"dailyChangeFormatted"];
  [defaults setObject:[RCTConvert NSString:snapshot[@"lastUpdated"]] forKey:@"lastUpdated"];
  [defaults setObject:[RCTConvert NSString:snapshot[@"lastUpdatedFormatted"]]
               forKey:@"lastUpdatedFormatted"];
  [defaults setObject:[RCTConvert NSString:snapshot[@"locale"]] forKey:@"locale"];
  [defaults setBool:[RCTConvert BOOL:snapshot[@"hasData"]] forKey:@"hasData"];
  if (snapshot[@"assetsJson"] != nil) {
    [defaults setObject:[RCTConvert NSString:snapshot[@"assetsJson"]] forKey:@"assetsJson"];
  }
  [defaults synchronize];

  Class reloader = NSClassFromString(@"WidgetReloader");
  if (reloader != nil) {
#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Warc-performSelector-leaks"
    [reloader performSelector:@selector(reloadAllTimelines)];
#pragma clang diagnostic pop
  }

  resolve(nil);
}

@end
